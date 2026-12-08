<template>
  <div class="space-y-6">
    <section class="rounded-xl border border-brand-100 bg-brand-50/60 p-4 sm:p-6 dark:border-brand-500/20 dark:bg-brand-500/5">
      <h2 class="flex items-center gap-2 text-theme-xl font-semibold text-gray-800 dark:text-white/90">
        <BookOpen class="size-5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
        {{ t('studentDetail.page.tabs.reports') }}
      </h2>
      <p class="mt-2 text-theme-sm leading-relaxed text-gray-700 dark:text-gray-300">
        {{ t('studentDetail.reports.description') }}
      </p>
      <p class="mt-3 text-theme-sm font-medium text-gray-800 dark:text-gray-200">
        {{ t('studentDetail.reports.gradeNote') }}
      </p>
    </section>

    <section class="min-w-0 space-y-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 class="text-lg font-semibold text-gray-800 dark:text-white/90">{{ t('reports.history') }}</h3>
        <button
          v-if="canGenerate"
          type="button"
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-theme-sm font-medium text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          @click="showModal = true"
        >
          <Plus class="size-4 shrink-0" aria-hidden="true" />
          {{ t('studentDetail.page.generateReport') }}
        </button>
      </div>

      <StatePanel v-if="error" :loading="false" :error="error" @retry="fetchPage" />

      <div v-else-if="loading" class="space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900" role="status" :aria-label="t('common.loading')">
        <div v-for="n in 3" :key="n" class="h-10 rounded-lg bg-gray-100 motion-safe:animate-pulse dark:bg-white/5"></div>
      </div>

      <div v-else-if="!rows.length" class="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-10 text-center dark:border-gray-800 dark:bg-gray-900">
        <span class="grid size-11 place-items-center rounded-full bg-gray-100 dark:bg-gray-800">
          <FileText class="size-5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
        </span>
        <p class="text-theme-sm text-gray-600 dark:text-gray-400">
          {{ canGenerate ? t('studentDetail.reports.emptyCanGenerate') : t('studentDetail.reports.empty') }}
        </p>
      </div>

      <div v-else class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <table class="block w-full text-left text-theme-sm md:table" :aria-label="t('reports.history')">
          <thead class="sr-only bg-gray-50 text-theme-xs text-gray-500 md:not-sr-only dark:bg-white/5 dark:text-gray-400">
            <tr>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('reports.quarter') }}</th>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('studentDetail.reports.colDate') }}</th>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('reports.reportLanguage') }}</th>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('common.status') }}</th>
              <th scope="col" class="px-4 py-3 font-medium">{{ t('reports.generatedBy') }}</th>
              <th scope="col" class="px-4 py-3"><span class="sr-only">{{ t('common.actions') }}</span></th>
            </tr>
          </thead>
          <tbody class="block divide-y divide-gray-200 md:table-row-group dark:divide-gray-800">
            <tr
              v-for="report in rows"
              :key="report.id"
              class="grid grid-cols-2 items-start gap-x-4 gap-y-3 p-4 text-gray-700 md:table-row md:[&>td]:px-4 md:[&>td]:py-3 dark:text-gray-300"
            >
              <td>
                <span class="mb-0.5 block text-theme-xs text-gray-500 md:hidden dark:text-gray-400" aria-hidden="true">{{ t('reports.quarter') }}</span>
                <span class="font-medium text-gray-800 dark:text-white/90">{{ t('studentDetail.common.quarterShort', { n: report.quarter }) }}</span>
              </td>
              <td>
                <span class="mb-0.5 block text-theme-xs text-gray-500 md:hidden dark:text-gray-400" aria-hidden="true">{{ t('studentDetail.reports.colDate') }}</span>
                <time :datetime="report.created_at">{{ formatDate(report.created_at) }}</time>
              </td>
              <td>
                <span class="mb-0.5 block text-theme-xs text-gray-500 md:hidden dark:text-gray-400" aria-hidden="true">{{ t('reports.reportLanguage') }}</span>
                <span class="uppercase">{{ report.language }}</span>
              </td>
              <td>
                <span class="mb-0.5 block text-theme-xs text-gray-500 md:hidden dark:text-gray-400" aria-hidden="true">{{ t('common.status') }}</span>
                <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-theme-xs font-medium" :class="statusClass(report.status)">
                  <CheckCircle2 v-if="report.status === 'completed'" class="size-3.5 shrink-0" aria-hidden="true" />
                  <Loader2 v-else-if="report.status === 'pending' || report.status === 'generating'" class="size-3.5 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
                  <XCircle v-else class="size-3.5 shrink-0" aria-hidden="true" />
                  {{ t(`studentDetail.reports.status.${report.status}`) }}
                </span>
              </td>
              <td class="[overflow-wrap:anywhere]">
                <span class="mb-0.5 block text-theme-xs text-gray-500 md:hidden dark:text-gray-400" aria-hidden="true">{{ t('reports.generatedBy') }}</span>
                {{ report.generated_by_name || '—' }}
              </td>
              <td class="self-end text-right">
                <router-link
                  v-if="report.status === 'completed'"
                  :to="`/reports/${report.id}`"
                  class="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-theme-sm font-medium text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 md:min-h-9 dark:text-brand-400 dark:hover:bg-brand-500/10"
                >
                  {{ t('studentDetail.reports.open') }}
                  <ChevronRight class="size-4 shrink-0" aria-hidden="true" />
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="!error && total > 0"
        v-model:current-page="page"
        v-model:page-size="pageSize"
        class="[&>div:last-child]:flex-wrap"
        :total="total"
        :page-sizes="[10, 20, 50]"
      />
    </section>

    <GenerateReportModal
      v-if="showModal"
      :student-id="studentPk"
      :student-name="studentName"
      :class-group="classGroup"
      @close="showModal = false"
      @generated="onGenerated"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { BookOpen, CheckCircle2, ChevronRight, FileText, Loader2, Plus, XCircle } from 'lucide-vue-next'
import Pagination from '@/components/ui/Pagination.vue'
import StatePanel from '@/components/analytics/StatePanel.vue'
import GenerateReportModal from '@/components/reports/GenerateReportModal.vue'
import { getStudentReportsPageApi } from '@/api/reports'
import type { ReportStatus, StudentReportListItem } from '@/types/report'
import { currentIntlLocale } from '@/i18n'

// studentPk is the student profile pk: that is what both the reports list
// endpoint and GenerateReportModal expect (same as ReportHistoryList today).
const props = defineProps<{
  studentPk: number
  canGenerate: boolean
  /** One-shot: opens the generate modal when it turns true. */
  openGenerate?: boolean
  studentName: string
  classGroup: string
}>()

const emit = defineEmits<{ (e: 'generate-opened'): void }>()

const { t } = useI18n()

const rows = ref<StudentReportListItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(true)
const error = ref('')
const showModal = ref(false)
let requestId = 0

function statusClass(status: ReportStatus): string {
  if (status === 'completed') return 'bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400'
  if (status === 'failed') return 'bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400'
  return 'bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-gray-300'
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(currentIntlLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  } catch {
    return iso
  }
}

async function fetchPage() {
  const id = ++requestId
  loading.value = true
  error.value = ''
  try {
    const res = await getStudentReportsPageApi(props.studentPk, { page: page.value, page_size: pageSize.value })
    if (id !== requestId) return
    rows.value = res.results
    total.value = res.count
  } catch {
    if (id !== requestId) return
    error.value = t('common.serverError')
  } finally {
    if (id === requestId) loading.value = false
  }
}

function onGenerated() {
  showModal.value = false
  if (page.value === 1) fetchPage()
  else page.value = 1
}

watch([page, pageSize], fetchPage)
watch(() => props.studentPk, () => {
  page.value = 1
  fetchPage()
})
onMounted(fetchPage)
watch(
  () => props.openGenerate,
  (open) => {
    if (!open) return
    if (props.canGenerate) showModal.value = true
    emit('generate-opened')
  },
  { immediate: true },
)
</script>
