<template>
  <div class="space-y-5">
    <section class="report-card">
      <div class="report-header"><h2>{{ t('schoolReports.monthly') }}</h2></div>
      <div v-if="report.months.length" class="overflow-x-auto p-4">
        <ol class="flex items-end gap-3" :aria-label="t('schoolReports.monthly')">
          <li v-for="month in report.months" :key="month.month" class="flex min-w-16 flex-1 flex-col items-center gap-2">
            <strong class="text-sm tabular-nums">{{ percent(month.attendance_rate) }}</strong>
            <div aria-hidden="true" class="flex h-24 w-8 items-end rounded-t bg-gray-100 dark:bg-gray-800">
              <div class="w-full rounded-t bg-teal-600 dark:bg-teal-400" :style="{ height: (month.attendance_rate ?? 0) + '%' }" />
            </div>
            <span class="whitespace-nowrap text-xs text-gray-600 dark:text-gray-400">{{ monthName(month.month) }}</span>
          </li>
        </ol>
      </div>
      <p v-else class="report-empty">{{ t('statistics.noRegisters') }}</p>
    </section>
    <section class="report-card">
      <div class="report-header"><h2>{{ t('schoolReports.byClass') }}</h2></div>
      <ReportTable v-slot="{ rows }" :columns="columns" :rows="report.rows" :pagination="report" :loading="loading" v-model:query="query">
        <tr v-for="row in rows" :key="row.id" class="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800" @click="open(row)">
          <td><button type="button" aria-haspopup="dialog" class="font-medium text-brand-700 dark:text-brand-300"
            @click.stop="open(row)">{{ row.name }}</button></td>
          <td>{{ percent(row.attendance_rate) }}</td><td>{{ row.absent }}</td><td>{{ row.recorded }}</td>
        </tr>
      </ReportTable>
      <p class="report-note">{{ t('schoolReports.attendanceNote') }}</p>
    </section>
    <StatisticsModalShell v-if="selected" open :title="selected.name" :subtitle="period" :note="t('schoolReports.attendanceNote')" @close="close">
      <ClassAttendanceOverview v-if="detail" :data="detail" hide-weekday>
        <template #student-name="{ row }">
          <RouterLink
            v-if="row.student_user_id"
            :to="{ name: 'StudentDetail', params: { userId: row.student_user_id }, query: { tab: 'attendance', quarter: quarter ?? undefined } }"
            :aria-label="row.student.full_name"
            class="rounded font-medium text-brand-700 underline underline-offset-2 focus-visible:outline-brand-500 dark:text-brand-300"
          >{{ row.student.short_name }}</RouterLink>
          <span v-else>{{ row.student.short_name }}</span>
        </template>
      </ClassAttendanceOverview>
      <StatePanel v-else :loading="!error" :error="error" @retry="open(selected)" />
    </StatisticsModalShell>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import ReportTable from './ReportTable.vue'
import { currentIntlLocale } from '@/i18n'
import type { NamedRow, SchoolReport, TableQuery } from '@/api/adminAnalytics'
import { getClassAttendanceOverviewApi, type ClassAttendanceOverviewResponse } from '@/api/analytics'
import ClassAttendanceOverview from '@/components/analytics/ClassAttendanceOverview.vue'
import StatePanel from '@/components/analytics/StatePanel.vue'
import StatisticsModalShell from '@/components/analytics/StatisticsModalShell.vue'

const props = defineProps<{ report: Extract<SchoolReport, { kind: 'student-attendance' }>; quarter: number | null; loading: boolean }>()
const query = defineModel<TableQuery>('query', { required: true })
const { t } = useI18n()
const columns = [
  { key: 'name', label: 'assignments.classGroup' },
  { key: 'attendance_rate', label: 'statistics.attendanceRate' },
  { key: 'absent', label: 'statistics.absent' },
  { key: 'recorded', label: 'schoolReports.recorded' },
] as const
const selected = ref<NamedRow | null>(null)
const detail = shallowRef<ClassAttendanceOverviewResponse | null>(null)
const error = ref('')
const period = computed(() => [props.report.year,
  props.quarter ? t('gradeReport.quarterOption', { quarter: props.quarter }) : t('statistics.allQuarters')].join(' · '))
let sequence = 0

function percent(value: number | null) {
  return value === null ? '—' : (value / 100).toLocaleString(currentIntlLocale(), { style: 'percent', maximumFractionDigits: 1 })
}

function monthName(month: string) {
  return new Date(month + '-01T12:00:00Z').toLocaleDateString(currentIntlLocale(), { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

function close() {
  sequence++
  selected.value = null
}

async function open(row: NamedRow) {
  const request = ++sequence
  selected.value = row
  detail.value = null
  error.value = ''
  try {
    const response = await getClassAttendanceOverviewApi(row.id, { quarter: props.quarter ?? undefined })
    if (request === sequence) detail.value = response.data
  } catch {
    if (request === sequence) error.value = t('statistics.loadError')
  }
}
</script>
