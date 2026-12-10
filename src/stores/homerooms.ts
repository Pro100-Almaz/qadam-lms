import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useAuthStore } from './auth'
import { getHomerooms, type HomeroomGroup } from '@/api/homeroomRecords'

export const useHomerooms = defineStore('homerooms', () => {
  const auth = useAuthStore()
  const groups = ref<HomeroomGroup[]>([])
  const loading = ref(false)
  const failed = ref(false)
  let sequence = 0

  async function load() {
    const request = ++sequence
    groups.value = []
    failed.value = false
    loading.value = Boolean(auth.user && auth.activeRoles.includes('teacher'))
    if (!loading.value) return
    try {
      const result = await getHomerooms()
      if (request === sequence) groups.value = result
    } catch {
      if (request === sequence) failed.value = true
    } finally {
      if (request === sequence) loading.value = false
    }
  }

  watch([() => auth.user?.id, () => auth.activeRole], load, { immediate: true })
  return { groups, loading, failed, load }
})
