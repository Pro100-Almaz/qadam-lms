<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <input v-model="search" type="search" class="w-full sm:w-72" :aria-label="t('schoolReports.searchTeacher')" :placeholder="t('schoolReports.searchTeacher')" />
      <details class="max-w-xl text-sm text-gray-600 dark:text-gray-400">
        <summary class="cursor-pointer">{{ t('schoolReports.fillHelp') }}</summary>
        <p class="mt-2">{{ t('schoolReports.fillNote') }}</p>
      </details>
    </div>
    <div class="grid items-start gap-5 lg:grid-cols-2">
      <section v-for="metric in metrics" :key="metric" class="report-card">
        <div class="report-header min-h-20">
          <h2>{{ t('teacherStats.' + metric) }}</h2>
          <select v-if="metric === 'grading'" v-model="category" :aria-label="t('assignments.category')">
            <option value="">{{ t('assignments.allCategories') }}</option>
            <option v-for="c in report.categories" :key="c.code" :value="c.code">{{ c.name }}</option>
          </select>
        </div>
        <table class="report-table">
          <thead><tr>
            <th scope="col">{{ t('homeworks.teacher') }}</th>
            <th scope="col" class="text-right" :aria-sort="descending[metric] ? 'descending' : 'ascending'">
              <button type="button" class="inline-flex items-center gap-1" @click="descending[metric] = !descending[metric]">
                {{ t('schoolReports.fillRate') }} <component :is="descending[metric] ? ArrowDown : ArrowUp" class="size-4" aria-hidden="true" />
              </button>
            </th>
          </tr></thead>
          <tbody><tr v-for="row in sorted[metric]" :key="row.id" class="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="open(row, metric)">
            <td><button type="button" aria-haspopup="dialog" class="text-left font-medium text-brand-700 dark:text-brand-300"
              @click.stop="open(row, metric)">{{ row.name }}</button></td>
            <td class="text-right">{{ display(row[metric], metric) }}</td>
          </tr></tbody>
        </table>
        <p v-if="!sorted[metric].length" class="report-empty">{{ t('common.noData') }}</p>
      </section>
    </div>
    <StatisticsModalShell v-if="selected" open :title="selected.name" :subtitle="subtitle"
      :note="t('schoolReports.fillNote')" @close="selected = null">
      <template #modes>
        <StatisticsTabs :model-value="activeMetric" :items="metricTabs" variant="segmented" @update:model-value="switchMetric" />
      </template>
      <TeacherStatistics :user-id="selected.id" :metric-only="activeMetric" :initial-quarter="quarter" :initial-category="category" />
    </StatisticsModalShell>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown, ArrowUp } from 'lucide-vue-next'
import type { FillMetric, SchoolReport, TeacherFillRow } from '@/api/adminAnalytics'
import type { Fulfillment } from '@/api/teachers'
import { currentIntlLocale } from '@/i18n'
import StatisticsModalShell from '@/components/analytics/StatisticsModalShell.vue'
import StatisticsTabs from '@/components/analytics/StatisticsTabs.vue'
import TeacherStatistics from '@/views/Teachers/TeacherStatistics.vue'

const props = defineProps<{ report: Extract<SchoolReport, { kind: 'teacher-fill' }>; quarter: number | null }>()
const category = defineModel<string>('category', { required: true })
const search = defineModel<string>('search', { required: true })
const { t } = useI18n()
const metrics = ['attendance', 'grading'] as const
const metricTabs = computed(() => metrics.map(value => ({ value, label: t('teacherStats.' + value) })))
const descending = reactive({ attendance: false, grading: false })
const selected = ref<TeacherFillRow | null>(null)
const activeMetric = ref<FillMetric>('attendance')
const subtitle = computed(() => [
  props.report.year, props.quarter ? t('gradeReport.quarterOption', { quarter: props.quarter }) : t('statistics.allQuarters'),
  activeMetric.value === 'grading' && props.report.categories.find(c => c.code === category.value)?.name,
].filter(Boolean).join(' · '))

function rate(value: Fulfillment) {
  return value.available && !value.missing_dates ? value.completed / value.available : null
}

function display(value: Fulfillment, metric: FillMetric) {
  const fraction = rate(value)
  if (fraction === null) return t(value.missing_dates ? 'teacherStats.missingDates' : 'teacherStats.empty.' + metric)
  return fraction.toLocaleString(currentIntlLocale(), { style: 'percent', maximumFractionDigits: 1 })
}

const filtered = computed(() => props.report.rows.filter(row =>
  row.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())))

function sortRows(metric: FillMetric) {
  return [...filtered.value].sort((left, right) => {
    const a = rate(left[metric])
    const b = rate(right[metric])
    if ((a === null) !== (b === null)) return a === null ? 1 : -1
    const order = (a ?? 0) - (b ?? 0)
    return (descending[metric] ? -order : order) || left.name.localeCompare(right.name, currentIntlLocale()) || left.id - right.id
  })
}

const sorted = computed(() => ({ attendance: sortRows('attendance'), grading: sortRows('grading') }))

function open(row: TeacherFillRow, metric: FillMetric) {
  activeMetric.value = metric
  selected.value = row
}

function switchMetric(value: string) {
  if (value === 'attendance' || value === 'grading') activeMetric.value = value
}
</script>
