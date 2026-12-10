import api from './client'
import { type ListResponse, unwrapList, unwrapPaginated } from './client'

export type AttendanceStatus = 'present' | 'absent'

export interface AttendanceMark {
  session: number
  student: number
  status: AttendanceStatus | null
}

export function saveOfferingAttendanceApi(offeringId: number, date: string, marks: AttendanceMark[]) {
  return api.post<(AttendanceMark & { id: number | null })[]>(
    `/offerings/${offeringId}/attendance/bulk/`, { date, marks },
  )
}

/** One student's attendance for one scheduled lesson on one date. */
export interface AttendanceRecord {
  id: number
  session: number
  schedule_id: number
  subject_name: string
  /** Student profile PK — not `user.id`. */
  student: number
  student_user_id: number
  student_name: string
  /** `YYYY-MM-DD`. */
  date: string
  status: AttendanceStatus
  created_at: string
}

export interface SessionAttendanceFilters {
  date?: string
  date_from?: string
  date_to?: string
  student?: number
  status?: AttendanceStatus
  page?: number
  page_size?: number
}

export interface StudentAttendanceFilters {
  date_from?: string
  date_to?: string
  offering?: number
  quarter?: number
  status?: AttendanceStatus
  page?: number
  page_size?: number
}

// ─── Session-scoped ───────────────────────────────────────────────────────────

/** Everyone's attendance for one scheduled lesson. Newest date first. */
export async function getSessionAttendanceApi(
  sessionId: number,
  params?: SessionAttendanceFilters,
) {
  const { data } = await api.get<ListResponse<AttendanceRecord>>(
    `/schedule-sessions/${sessionId}/attendance/`,
    { params },
  )
  return { data: unwrapList(data), hasNext: !Array.isArray(data) && Boolean(data.next) }
}

/** Read every saved mark before treating a missing cell as unmarked. */
export async function getSessionDayMarks(session: number, date: string) {
  const records: AttendanceRecord[] = []
  let page = 1
  while (true) {
    const { data, hasNext } = await getSessionAttendanceApi(session, { date, page, page_size: 200 })
    records.push(...data)
    if (!hasNext) return records
    page++
  }
}

export function createSessionAttendanceApi(
  sessionId: number,
  data: { student: number; date: string; status: AttendanceStatus },
) {
  return api.post<AttendanceRecord>(`/schedule-sessions/${sessionId}/attendance/`, data)
}

// ─── Single record ────────────────────────────────────────────────────────────

export function getAttendanceRecordApi(id: number) {
  return api.get<AttendanceRecord>(`/attendance/${id}/`)
}

export function updateAttendanceRecordApi(id: number, data: { status: AttendanceStatus }) {
  return api.patch<AttendanceRecord>(`/attendance/${id}/`, data)
}

export function deleteAttendanceRecordApi(id: number) {
  return api.delete<void>(`/attendance/${id}/`)
}

// ─── Student-scoped ───────────────────────────────────────────────────────────

/** One student's history across every subject — `subject_name` tells the rows apart. */
export async function getStudentAttendanceApi(
  studentId: number,
  params?: StudentAttendanceFilters,
) {
  const { data } = await api.get<ListResponse<AttendanceRecord>>(
    `/students/${studentId}/attendance/`,
    { params },
  )
  // Paginated server-side (newest first, max page_size 200).
  return unwrapPaginated(data)
}
