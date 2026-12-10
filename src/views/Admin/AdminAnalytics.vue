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
        <TeacherFillTables v-else-if="report.kind === 'teacher-fill'" :report="report" :quarter="quarter"
          v-model:category="fillCategory" v-model:search="teacherSearch" />
        <SchoolAttendance v-else-if="report.kind === 'student-attendance'" :report="report" :quarter="quarter" />
        <section v-else-if="report.kind === 'assignment-results'" class="report-card">
          <div class="report-header">
            <h2>{{ t('schoolReports.assignment-results') }}</h2>
            <div class="flex flex-wrap gap-2">
              <select v-model="subject" :aria-label="t('assignments.subject')">
                <option :value="null">{{ t('assignments.allSubjects') }}</option>
                <option v-for="[id, name] in subjects" :key="id" :value="id">{{ name }}</option>
              </select>
              <select v-model="classId" :aria-label="t('assignments.classGroup')">
                <option :value="null">{{ t('timetable.allClasses') }}</option>
                <option v-for="[id, name] in classes" :key="id" :value="id">{{ name }}</option>
              </select>
              <select v-model="resultCategory" :aria-label="t('assignments.category')">
                <option value="">{{ t('assignments.allCategories') }}</option>
                <option v-for="c in report.categories" :key="c.code" :value="c.code">{{ c.name }}</option>
              </select>
            </div>
          </div>
          <div class="overflow-x-auto">
            <table class="report-table">
              <thead><tr><th>{{ t('assignments.subject') }}</th><th>{{ t('assignments.classGroup') }}</th><th>{{ t('schoolReports.score') }}</th><th>{{ t('schoolReports.coverage') }}</th></tr></thead>
              <tbody><tr v-for="r in filteredResults" :key="r.id">
                <td>{{ r.subject }}</td><td>{{ r.class_group }}</td><td>{{ r.mean_score === null ? '—' : n(r.mean_score / 100, percentFormat) }}</td>
                <td>{{ n(r.graded) }} / {{ n(r.possible) }}</td>
              </tr></tbody>
            </table>
          </div>
          <p v-if="!filteredResults.length" class="report-empty">{{ t('common.noData') }}</p>
          <p class="report-note">{{ t('schoolReports.scoreNote') }}</p>
        </section>
        <section v-else-if="report.kind === 'teaching-workload'" class="report-card">
          <div class="report-header"><h2>{{ t('schoolReports.teaching-workload') }}</h2></div>
          <div class="overflow-x-auto">
            <table class="report-table">
              <thead><tr><th>{{ t('homeworks.teacher') }}</th><th>{{ t('schoolReports.hours') }}</th><th>{{ t('schoolReports.classes') }}</th><th>{{ t('schoolReports.offerings') }}</th></tr></thead>
              <tbody><tr v-for="r in report.rows" :key="r.id">
                <td>{{ r.name }}</td>
                <td><div v-if="r.hours !== null" class="flex items-center gap-3">
                  <span class="w-14">{{ n(r.hours) }}</span>
                  <div aria-hidden="true" class="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                    <div class="h-full bg-brand-500" :style="{ width: 100 * r.hours / maxHours + '%' }" />
                  </div>
                </div><span v-else>{{ t('teacherStats.missingDates') }}</span></td>
                <td>{{ r.classes }}</td><td>{{ r.offerings }}</td>
              </tr></tbody>
            </table>
          </div>
          <p v-if="!report.rows.length" class="report-empty">{{ t('common.noData') }}</p>
          <p class="report-note">{{ t('schoolReports.hoursNote') }}</p>
        </section>
      </section>
    </main>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { currentIntlLocale } from '@/i18n'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import StatisticsTabs from '@/components/analytics/StatisticsTabs.vue'
import StatePanel from '@/components/analytics/StatePanel.vue'
import TeacherFillTables from './TeacherFillTables.vue'
import SchoolAttendance from './SchoolAttendance.vue'
import { getSchoolReport, type ReportName, type SchoolReport } from '@/api/adminAnalytics'

const { t, locale } = useI18n()
const percentFormat = { style: 'percent', maximumFractionDigits: 1 } as const
const n = (value: number, options?: Intl.NumberFormatOptions) => value.toLocaleString(currentIntlLocale(), options)
const periods = [null, 1, 2, 3, 4]
const kinds: ReportName[] = ['teacher-fill', 'student-attendance', 'assignment-results', 'teaching-workload']
const tabs = computed(() => kinds.map(value => ({ value, label: t('schoolReports.' + value) })))
const tab = ref<ReportName>('teacher-fill')
const quarter = ref<number | null>(null)
const fillCategory = ref('')
const resultCategory = ref('')
const teacherSearch = ref('')
const subject = ref<number | null>(null)
const classId = ref<number | null>(null)
const category = computed(() => tab.value === 'teacher-fill' ? fillCategory.value
  : tab.value === 'assignment-results' ? resultCategory.value : '')
const report = shallowRef<SchoolReport | null>(null)
const year = ref<string | null>(null)
const loading = ref(false)
const error = ref('')
const resultRows = computed(() => report.value?.kind === 'assignment-results' ? report.value.rows : [])
const classes = computed(() => new Map(resultRows.value.map(r => [r.class_id, r.class_group])))
const subjects = computed(() => new Map(resultRows.value.map(r => [r.subject_id, r.subject])))
const filteredResults = computed(() => resultRows.value.filter(r =>
  (!subject.value || subject.value === r.subject_id) && (!classId.value || classId.value === r.class_id)))
const maxHours = computed(() => report.value?.kind === 'teaching-workload' ? report.value.rows[0]?.hours || 1 : 1)
let sequence = 0

function setTab(value: string) {
  const match = kinds.find(kind => kind === value)
  if (match) tab.value = match
}

async function load() {
  const request = ++sequence
  report.value = null
  loading.value = true
  error.value = ''
  try {
    const result = await getSchoolReport(tab.value, quarter.value, category.value)
    if (request === sequence) {
      year.value = result.year
      report.value = result
    }
  } catch {
    if (request === sequence) error.value = t('statistics.loadError')
  } finally {
    if (request === sequence) loading.value = false
  }
}

watch([tab, quarter, category, locale], load, { immediate: true })
</script>

<style scoped>
@reference "../../assets/main.css";
.reports :deep(.report-card) { @apply min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-gray-900; }
.reports :deep(.report-header) { @apply flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800; }
.reports :deep(.report-header h2) { @apply text-base font-semibold; }
.reports :deep(select), .reports :deep(input[type=search]) { @apply max-w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900; }
.reports :deep(.report-table) { @apply w-full text-left text-sm tabular-nums; }
.reports :deep(.report-table th) { @apply bg-gray-50 px-4 py-3 text-xs font-medium text-gray-600 dark:bg-gray-800/60 dark:text-gray-300; }
.reports :deep(.report-table td) { @apply border-t border-gray-100 px-4 py-3 dark:border-gray-800; }
.reports :deep(.report-empty) { @apply px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400; }
.reports :deep(.report-note) { @apply border-t border-gray-100 px-5 py-3 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-400; }
</style>
