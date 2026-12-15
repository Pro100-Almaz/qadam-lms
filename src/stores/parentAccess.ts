import { defineStore } from 'pinia'
import { ref } from 'vue'

export const PARENT_ACCESS_BLOCKED = 'parent_access_blocked'

/** True when an API error is the school's "unpaid balance" block on a parent. */
export function isParentAccessBlocked(err: unknown): boolean {
  return (err as { response?: { data?: { code?: string } } })?.response?.data?.code === PARENT_ACCESS_BLOCKED
}

/** Whether the signed-in parent is currently blocked by the school. */
export const useParentAccessStore = defineStore('parentAccess', () => {
  const blocked = ref(false)
  return { blocked }
})
