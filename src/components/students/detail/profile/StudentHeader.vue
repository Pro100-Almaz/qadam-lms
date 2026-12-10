<template>
  <div
    v-if="loading || !student"
    class="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:gap-4 dark:border-gray-800 dark:bg-gray-900"
    role="status"
    :aria-label="t('common.loading')"
  >
    <div class="size-11 shrink-0 animate-pulse rounded-full bg-gray-100 sm:size-14 dark:bg-white/5"></div>
    <div class="min-w-0 flex-1 space-y-2">
      <div class="h-5 w-48 max-w-full animate-pulse rounded bg-gray-100 dark:bg-white/5"></div>
      <div class="h-3.5 w-64 max-w-full animate-pulse rounded bg-gray-100 dark:bg-white/5"></div>
    </div>
  </div>

  <div
    v-else
    class="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex sm:items-center sm:gap-4 dark:border-gray-800 dark:bg-gray-900"
  >
    <img
      v-if="student.user.avatar"
      :src="student.user.avatar"
      :alt="fullName"
      class="size-11 shrink-0 rounded-full object-cover sm:size-14"
    />
    <div
      v-else
      class="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-700 sm:size-14 sm:text-theme-xl dark:bg-brand-500/15 dark:text-brand-300"
      aria-hidden="true"
    >
      {{ initials }}
    </div>

    <div class="min-w-0 flex-1 [overflow-wrap:anywhere]">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 class="w-full text-lg font-semibold text-gray-800 sm:w-auto sm:text-theme-xl dark:text-white/90">{{ fullName }}</h1>
        <span
          v-if="student.current_class_group"
          class="inline-flex max-w-full items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-700 dark:bg-white/10 dark:text-gray-300"
        >
          <GraduationCap class="size-3 shrink-0" aria-hidden="true" />
          <span>{{ student.current_class_group.display_name }}</span>
        </span>
        <span v-if="schoolGroup" class="inline-flex max-w-full items-center gap-1.5 text-theme-xs font-medium text-gray-600 dark:text-gray-400">
          <img
            v-if="schoolGroup.avatar"
            :src="schoolGroup.avatar"
            :alt="schoolGroup.name"
            class="size-6 shrink-0 rounded-md object-cover"
          />
          <span>{{ schoolGroup.name }}</span>
        </span>
      </div>
      <p class="mt-0.5 text-theme-sm text-gray-500 sm:truncate dark:text-gray-400">{{ student.user.email }}</p>
    </div>

    <div v-if="$slots.actions" class="col-span-full grid gap-2 sm:flex sm:flex-wrap sm:items-center">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { GraduationCap } from 'lucide-vue-next'
import { getSchoolGroupApi, type SchoolGroup } from '@/api/auth'
import type { StudentDetail } from '@/types/student'

/**
 * One identity row: who this is, which class and house, and the page's actions
 * (the parent fills the `actions` slot). The school-house logo is decorative,
 * so a failed fetch just hides it.
 */
const props = defineProps<{
  student: Pick<StudentDetail, 'user' | 'current_class_group' | 'school_group'> | null
  loading?: boolean
}>()

const { t } = useI18n()

const fullName = computed(() =>
  props.student ? `${props.student.user.last_name} ${props.student.user.first_name}`.trim() : '',
)
const initials = computed(() => {
  const u = props.student?.user
  return ((u?.last_name?.[0] || '') + (u?.first_name?.[0] || '')).toUpperCase()
})

const schoolGroup = ref<SchoolGroup | null>(null)

watch(
  () => props.student?.school_group,
  async (id, _old, onCleanup) => {
    schoolGroup.value = null
    if (id == null) return
    let stale = false
    onCleanup(() => { stale = true })
    try {
      const { data } = await getSchoolGroupApi(id)
      if (!stale) schoolGroup.value = data
    } catch (err) {
      console.warn('School group failed to load', err)
    }
  },
  { immediate: true },
)
</script>
