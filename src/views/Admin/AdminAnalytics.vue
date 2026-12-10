<template>
  <AdminLayout>
    <main class="reports space-y-5 text-gray-800 dark:text-gray-100">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">{{ t('nav.analytics') }}</h1>
          <p v-if="year" class="mt-1 text-sm text-gray-500 dark:text-gray-400">{{ year }}</p>
        </div>
        <div role="group" :aria-label="t('statistics.quarter')" class="flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-900">
          <button v-for="q in periods" :key="q ?? 'all'" type="button" :aria-pressed="quarter === q"
            class="min-h-9 rounded-lg px-3 text-sm font-medium"
            :class="quarter === q ? 'bg-brand-600 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'"
            @click="quarter = q">{{ q ? t('studentDetail.common.quarterShort', { n: q }) : t('statistics.allQuarters') }}</button>
        </div>
      </header>
      <nav role="tablist" :aria-label="t('nav.analytics')" class="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
        <StatisticsTabs :model-value="tab" :items="tabs" id-prefix="school-reports" @update:model-value="setTab" />
      </nav>
      <section id="school-reports-panel" role="tabpanel" :aria-labelledby="'school-reports-tab-' + tab">
        <StatePanel v-if="!report" :loading="loading" :error="error" @retry="load" />
        <p v-else-if="!report.year" class="report-empty">{{ t('schoolReports.noYear') }}</p>
        <TeacherFillTables v-else-if="report.kind === 'teacher-fill'" :report="report" :quarter="quarter" :loading="loading"
          :queries="{ attendance: tables['teacher-fill'], grading: tables.grading }" @query="updateFillTable"
          v-model:category="fillCategory" v-model:search="teacherSearch" />
        <SchoolAttendance v-else-if="report.kind === 'student-attendance'" :report="report" :quarter="quarter"
          :loading="loading" v-model:query="tables['student-attendance']" />
        <section v-else-if="report.kind === 'assignment-results'" class="report-card">
          <div class="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <h2 class="mb-4 font-semibold">{{ t('schoolReports.assignment-results') }}</h2>
            <div class="grid gap-3 sm:grid-cols-3">
              <SelectMenu v-model="subject" :options="report.subjects" searchable clearable
                :aria-label="t('assignments.subject')" :placeholder="t('assignments.allSubjects')" :clear-label="t('assignments.allSubjects')" />
              <SelectMenu v-model="classId" :options="report.classes" searchable clearable
                :aria-label="t('assignments.classGroup')" :placeholder="t('timetable.allClasses')" :clear-label="t('timetable.allClasses')" />
              <SelectMenu v-model="resultCategory" :options="resultCategories" searchable clearable
                :aria-label="t('assignments.category')" :placeholder="t('assignments.allCategories')" :clear-label="t('assignments.allCategories')" />
            </div>
          </div>
          <ReportTable v-slot="{ rows }" :columns="resultColumns" :rows="report.rows" :pagination="report" :loading="loading"
            v-model:query="tables['assignment-results']">
            <tr v-for="r in rows" :key="r.id">
              <td>{{ r.subject }}</td><td>{{ r.class_group }}</td><td>{{ r.mean_score === null ? '—' : n(r.mean_score / 100, percentFormat) }}</td>
              <td>{{ n(r.graded) }} / {{ n(r.possible) }}</td>
            </tr>
          </ReportTable>
          <p class="report-note">{{ t('schoolReports.scoreNote') }}</p>
        </section>
        <section v-else-if="report.kind === 'teaching-workload'" class="report-card">
          <div class="report-header"><h2>{{ t('schoolReports.teaching-workload') }}</h2></div>
          <ReportTable v-slot="{ rows }" :columns="workloadColumns" :rows="report.rows" :pagination="report" :loading="loading"
            v-model:query="tables['teaching-workload']">
            <tr v-for="r in rows" :key="r.id">
              <td>{{ r.name }}</td>
              <td><div v-if="r.hours !== null" class="flex items-center gap-3">
                <span class="w-14">{{ n(r.hours) }}</span>
                <div aria-hidden="true" class="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                  <div class="h-full bg-brand-500" :style="{ width: 100 * r.hours / (report.max_hours || 1) + '%' }" />
                </div>
              </div><span v-else>{{ t('teacherStats.missingDates') }}</span></td>
              <td>{{ r.classes }}</td><td>{{ r.offerings }}</td>
            </tr>
          </ReportTable>
          <p class="report-note">{{ t('schoolReports.hoursNote') }}</p>
        </section>
      </section>
    </main>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { currentIntlLocale } from '@/i18n'
import SelectMenu from '@/components/ui/SelectMenu.vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import StatisticsTabs from '@/components/analytics/StatisticsTabs.vue'
import StatePanel from '@/components/analytics/StatePanel.vue'
import ReportTable from './ReportTable.vue'
import TeacherFillTables from './TeacherFillTables.vue'
import SchoolAttendance from './SchoolAttendance.vue'
import { getSchoolReport, type FillMetric, type ReportName, type SchoolReport, type TableQuery } from '@/api/adminAnalytics'

const { t, locale } = useI18n()
const percentFormat = { style: 'percent', maximumFractionDigits: 1 } as const
const n = (value: number, options?: Intl.NumberFormatOptions) => value.toLocaleString(currentIntlLocale(), options)
const periods = [null, 1, 2, 3, 4]
const kinds: ReportName[] = ['teacher-fill', 'student-attendance', 'assignment-results', 'teaching-workload']
const tabs = computed(() => kinds.map(value => ({ value, label: t('schoolReports.' + value) })))
const tab = ref<ReportName>('teacher-fill')
const quarter = ref<number | null>(null)
const fillCategory = ref<string | null>(null)
const resultCategory = ref<string | null>(null)
const teacherSearch = ref('')
const subject = ref<number | null>(null)
const classId = ref<number | null>(null)
function tableQuery(ordering: string): TableQuery {
  return { ordering, page: 1, page_size: 10 }
}

const tables = reactive({
  'teacher-fill': tableQuery('fill_rate'),
  grading: tableQuery('fill_rate'),
  'student-attendance': tableQuery('-absent'),
  'assignment-results': tableQuery('subject'),
  'teaching-workload': tableQuery('-hours'),
})
function updateFillTable(metric: FillMetric, query: TableQuery) {
  tables[metric === 'attendance' ? 'teacher-fill' : 'grading'] = query
}

const searchTerm = ref('')
watch(teacherSearch, (value, _, onCleanup) => {
  const timer = window.setTimeout(() => { searchTerm.value = value.trim() }, 250)
  onCleanup(() => window.clearTimeout(timer))
})
watch(quarter, () => { for (const query of Object.values(tables)) query.page = 1 })
watch(searchTerm, () => { tables['teacher-fill'].page = tables.grading.page = 1 })
watch(fillCategory, () => { tables.grading.page = 1 })
watch([subject, classId, resultCategory], () => { tables['assignment-results'].page = 1 })

const params = computed(() => {
  const base = { ...tables[tab.value], quarter: quarter.value ?? undefined }
  if (tab.value === 'teacher-fill') return {
    ...base, search: searchTerm.value || undefined, category: fillCategory.value ?? undefined,
    grading_page: tables.grading.page, grading_page_size: tables.grading.page_size, grading_ordering: tables.grading.ordering,
  }
  if (tab.value === 'assignment-results') return {
    ...base, category: resultCategory.value ?? undefined, subject_id: subject.value ?? undefined, class_id: classId.value ?? undefined,
  }
  return base
})
const report = shallowRef<SchoolReport | null>(null)
const year = ref<string | null>(null)
const loading = ref(false)
const error = ref('')
const resultCategories = computed(() => report.value?.kind === 'assignment-results'
  ? report.value.categories.map(c => ({ value: c.code, label: c.name })) : [])
const resultColumns = [
  { key: 'subject', label: 'assignments.subject' },
  { key: 'class_group', label: 'assignments.classGroup' },
  { key: 'mean_score', label: 'schoolReports.score' },
  { key: 'coverage', label: 'schoolReports.coverage' },
] as const
const workloadColumns = [
  { key: 'name', label: 'homeworks.teacher' },
  { key: 'hours', label: 'schoolReports.hours' },
  { key: 'classes', label: 'schoolReports.classes' },
  { key: 'offerings', label: 'schoolReports.offerings' },
] as const
let sequence = 0

function setTab(value: string) {
  const match = kinds.find(kind => kind === value)
  if (match) tab.value = match
}

async function load() {
  const request = ++sequence
  if (report.value?.kind !== tab.value) report.value = null
  loading.value = true
  error.value = ''
  try {
    const result = await getSchoolReport(tab.value, params.value)
    if (request === sequence) {
      year.value = result.year
      report.value = result
    }
  } catch {
    if (request === sequence) {
      report.value = null
      error.value = t('statistics.loadError')
    }
  } finally {
    if (request === sequence) loading.value = false
  }
}

watch([params, locale], load, { immediate: true })
</script>

<style scoped>
@reference "../../assets/main.css";
.reports :deep(.report-card) { @apply min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-gray-900; }
.reports :deep(.report-header) { @apply flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800; }
.reports :deep(.report-header h2) { @apply text-base font-semibold; }
.reports :deep(input[type=search]) { @apply max-w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900; }
.reports :deep(.report-table) { @apply w-full text-left text-sm tabular-nums; }
.reports :deep(.report-table th) { @apply bg-gray-50 px-4 py-3 text-xs font-medium text-gray-600 dark:bg-gray-800/60 dark:text-gray-300; }
.reports :deep(.report-table td) { @apply border-t border-gray-100 px-4 py-3 dark:border-gray-800; }
.reports :deep(.report-empty) { @apply px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400; }
.reports :deep(.report-note) { @apply border-t border-gray-100 px-5 py-3 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-400; }
</style>
