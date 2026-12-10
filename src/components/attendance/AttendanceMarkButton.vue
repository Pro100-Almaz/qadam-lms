<template>
  <button
    type="button"
    :disabled="disabled"
    :aria-label="label + ' — ' + t('attendance.' + (status ?? 'unmarked'))"
    :title="t('attendance.' + (status ?? 'unmarked'))"
    class="inline-flex size-11 items-center xl:size-6 justify-center rounded border align-middle focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-default"
    :class="colors[status ?? 'unmarked']"
    @click="emit('change', next[status ?? 'unmarked'])"
  >
    <Check v-if="status === 'present'" class="size-4" aria-hidden="true" />
    <Minus v-if="status === 'absent'" class="size-4" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { Check, Minus } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import type { AttendanceStatus } from '@/api/attendance'

defineProps<{ status: AttendanceStatus | null; label: string; disabled: boolean }>()
const emit = defineEmits<{ change: [status: AttendanceStatus | null] }>()
const { t } = useI18n()
const next = { unmarked: 'present', present: 'absent', absent: null } as const
const colors = {
  unmarked: 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900',
  present: 'border-green-600 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300',
  absent: 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}
</script>
