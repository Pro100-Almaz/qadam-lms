<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <input v-model="search" type="search" class="w-full sm:w-72" :aria-label="t('schoolReports.searchTeacher')" :placeholder="t('schoolReports.searchTeacher')" />
      <details class="max-w-xl text-sm text-gray-600 dark:text-gray-400">
        <summary class="cursor-pointer">{{ t('schoolReports.fillHelp') }}</summary>
        <p class="mt-2">{{ t('schoolReports.fillNote') }}</p>
      </details>
    </div>
    <div class="fill-tables grid gap-5 lg:grid-cols-2 lg:gap-y-0" :style="{ '--fill-rows': rowCount }">
      <section v-for="metric in metrics" :key="metric" class="report-card">
        <div class="report-header min-h-20">
          <h2>{{ t('teacherStats.' + metric) }}</h2>
          <SelectMenu v-if="metric === 'grading'" v-model="category" class="w-full sm:w-52" :options="categoryOptions"
            searchable clearable hide-label :aria-label="t('assignments.category')" :placeholder="t('assignments.allCategories')"
            :clear-label="t('assignments.allCategories')" />
        </div>
        <ReportTable v-slot="{ rows }" class="fill-report" :columns="columns" :loading="loading" :query="queries[metric]"
          :pagination="pages[metric]" :rows="pages[metric].rows" @update:query="value => emit('query', metric, value)">
          <tr v-for="row in rows" :key="row.id" class="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="open(row, metric)">
            <td><button type="button" aria-haspopup="dialog" class="text-left font-medium text-brand-700 dark:text-brand-300"
              @click.stop="open(row, metric)">{{ row.name }}</button></td>
            <td class="text-right">{{ display(row[metric], metric) }}</td>
          </tr>
        </ReportTable>
      </section>
    </div>
    <StatisticsModalShell v-if="selected" open :title="selected.name" :subtitle="subtitle"
      :note="t('schoolReports.fillNote')" @close="selected = null">
      <template #modes>
        <StatisticsTabs :model-value="activeMetric" :items="metricTabs" variant="segmented" @update:model-value="switchMetric" />
      </template>
      <TeacherStatistics :user-id="selected.id" :metric-only="activeMetric" :initial-quarter="quarter" :initial-category="category ?? undefined" />
    </StatisticsModalShell>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ReportTable from './ReportTable.vue'
import type { FillMetric, SchoolReport, TableQuery, TeacherFillRow } from '@/api/adminAnalytics'
import type { Fulfillment } from '@/api/teachers'
import { currentIntlLocale } from '@/i18n'
import SelectMenu from '@/components/ui/SelectMenu.vue'
import StatisticsModalShell from '@/components/analytics/StatisticsModalShell.vue'
import StatisticsTabs from '@/components/analytics/StatisticsTabs.vue'
import TeacherStatistics from '@/views/Teachers/TeacherStatistics.vue'

const emit = defineEmits<{ query: [metric: FillMetric, value: TableQuery] }>()
const props = defineProps<{ queries: Record<FillMetric, TableQuery>; report: Extract<SchoolReport, { kind: 'teacher-fill' }>; quarter: number | null; loading: boolean }>()
const category = defineModel<string | null>('category', { required: true })
const search = defineModel<string>('search', { required: true })
const { t } = useI18n()
const categoryOptions = computed(() => props.report.categories.map(c => ({ value: c.code, label: c.name })))
const metrics = ['attendance', 'grading'] as const
const metricTabs = computed(() => metrics.map(value => ({ value, label: t('teacherStats.' + value) })))
const columns = [
  { key: 'name', label: 'homeworks.teacher' },
  { key: 'fill_rate', label: 'schoolReports.fillRate', align: 'right' },
] as const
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

const pages = computed(() => ({ attendance: props.report, grading: props.report.grading }))
const rowCount = computed(() => props.loading ? 1 : Math.max(1, props.report.rows.length, props.report.grading.rows.length))

function open(row: TeacherFillRow, metric: FillMetric) {
  activeMetric.value = metric
  selected.value = row
}

function switchMetric(value: string) {
  if (value === 'attendance' || value === 'grading') activeMetric.value = value
}
</script>

<style scoped>
@media (min-width: 1024px) {
  /* Both cards share tracks for the title, column headings, data rows and footer. */
  .fill-tables {
    grid-template-rows: auto auto repeat(var(--fill-rows), auto) auto;
  }

  .fill-tables > section,
  .fill-report :deep(table),
  .fill-report :deep(tbody) {
    display: grid;
    grid-template-rows: subgrid;
  }

  .fill-tables > section { grid-row: 1 / -1; }
  .fill-report,
  .fill-report :deep(.overflow-x-auto) { display: contents; }
  .fill-report :deep(table) { grid-row: 2 / -2; }
  .fill-report :deep(thead) { display: block; }
  .fill-report :deep(tbody) { grid-row: 2 / -1; }

  .fill-report :deep(tr) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    overflow-wrap: anywhere;
  }

  .fill-report :deep(td),
  .fill-report :deep(th) { align-content: center; }
  .fill-report :deep(td[colspan]) { grid-column: 1 / -1; }
}
</style>
