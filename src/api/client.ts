import axios from 'axios'
import i18n, { currentIntlLocale } from '@/i18n'
import type { AuthTokens, SelectableUserRole } from '@/types/auth'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// ─── In-memory access token (never stored in localStorage) ────────────────────

let accessToken: string | null = null
let activeRole: SelectableUserRole | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function setActiveRoleHeader(role: SelectableUserRole | null) {
  activeRole = role
}

// ─── Generic list response helpers ────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type ListResponse<T> = T[] | PaginatedResponse<T>

export function unwrapList<T>(data: ListResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results ?? []
}

export function unwrapPaginated<T>(data: ListResponse<T>): PaginatedResponse<T> {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data as PaginatedResponse<T>
}

/** True when an API error is the school's "unpaid balance" block on a parent. */
export function isParentAccessBlocked(err: unknown): boolean {
  const res = (err as { response?: { status?: number; data?: { code?: string } } })?.response
  return res?.status === 403 && res.data?.code === 'parent_access_blocked'
}

// ─── Request interceptor ──────────────────────────────────────────────────────

api.interceptors.request.use((config) => {
  // The browser's own header carries the OS language, not the one picked in
  // the app's switcher — so localized API text follows the switcher instead.
  config.headers['Accept-Language'] = currentIntlLocale()
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
    if (activeRole) {
      config.headers['X-Active-Role'] = activeRole
    }
  }
  return config
})

// ─── Refresh-in-flight dedupe ─────────────────────────────────────────────────
// Simple JWT rotates the refresh token on every successful /auth/token/refresh/
// call and blacklists the previous one. If multiple callers race (App init,
// router guard, 401 interceptor) they all send the same refresh and all but the
// first get a 401 because the token was just blacklisted. The failing branches
// then wipe the *rotated* token from localStorage, logging the user out.
// Funnel every refresh through a single in-flight promise so concurrent callers
// await the same network call.

let refreshInFlight: Promise<string> | null = null

export function refreshAccessToken(): Promise<string> {
  if (refreshInFlight) return refreshInFlight

  const refresh = localStorage.getItem('refresh_token')
  if (!refresh) {
    return Promise.reject(new Error('No refresh token'))
  }

  refreshInFlight = axios
    .post<AuthTokens>(`${api.defaults.baseURL}/auth/token/refresh/`, { refresh })
    .then(({ data }) => {
      setAccessToken(data.access)
      if (data.refresh) {
        localStorage.setItem('refresh_token', data.refresh)
      }
      return data.access
    })
    .finally(() => {
      refreshInFlight = null
    })

  return refreshInFlight
}

// ─── Response interceptor (401 refresh) ───────────────────────────────────────

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const access = await refreshAccessToken()
        original.headers.Authorization = `Bearer ${access}`
        return api(original)
      } catch {
        setAccessToken(null)
        localStorage.removeItem('refresh_token')
        window.dispatchEvent(new Event('auth:logout'))
      }
    }
    return Promise.reject(error)
  },
)

// ─── Response interceptor (global error toasts) ──────────────────────────────

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Lazy import to avoid circular dependency at module load time
    import('@/composables/useToast').then(({ useToast }) => {
      const { error: showError } = useToast()
      const blocked = isParentAccessBlocked(error)

      if (error.response) {
        const status = error.response.status

        if (status === 401) return
        if (status === 429) {
          showError('Too many requests', 'Please wait and try again')
        } else if (blocked) {
          // /parents/me/ pages render the notice themselves.
          if (!String(error.config?.url ?? '').startsWith('/parents/me/')) {
            showError(String(i18n.global.t('parentAccess.blocked')))
          }
        } else if (status === 403) {
          showError(String(i18n.global.t('permissions.outsideTeachingPeriod')))
        } else if (status >= 500) {
          showError('Server error', 'Please try again later')
        }
      } else if (error.code === 'ERR_NETWORK') {
        showError('Connection lost', 'Check your internet connection')
      }
    })

    return Promise.reject(error)
  },
)

export default api
