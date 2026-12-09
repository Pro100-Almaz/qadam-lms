<template>
  <div class="space-y-5 text-gray-800 dark:text-gray-100">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div class="flex items-center gap-2.5">
        <CalendarDays aria-hidden="true" class="size-5 text-gray-500" />
        <h2 class="font-semibold">{{ t('statistics.quarter') }}</h2>
        <span v-if="year" class="text-sm tabular-nums text-gray-500 dark:text-gray-400">{{ year }}</span>
      </div>
      <div class="flex max-w-full flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-900" role="group" :aria-label="t('statistics.quarter')">
        <button v-for="q in periods" :key="q ?? 'year'" type="button"
          class="min-h-9 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-brand-500"
          :class="quarter === q ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'"
          :aria-pressed="quarter === q" :aria-label="q ? t('gradeReport.quarterOption', { quarter: q }) : t('statistics.allQuarters')"
          @click="quarter = quarter === q ? null : q">
          {{ q ? t('studentDetail.common.quarterShort', { n: q }) : t('statistics.allQuarters') }}
        </button>
      </div>
    </div>
    <StatePanel v-if="!data" :loading="loading" :error="error" @retry="load" />
    <div v-else class="grid items-start gap-5 xl:grid-cols-2">
      <section v-for="metric in metrics" :key="metric" class="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
        <header class="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <div class="flex items-center gap-2.5">
            <div class="grid size-9 shrink-0 place-items-center rounded-xl"
              :class="metric === 'attendance' ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'">
              <component :is="metric === 'attendance' ? CalendarCheck : ClipboardCheck" aria-hidden="true" class="size-5" />
            </div>
            <h3 class="font-semibold">{{ t('teacherStats.' + metric) }}</h3>
          </div>
          <select v-if="metric === 'grading'" v-model="category" :aria-label="t('assignments.category')"
            class="max-w-full rounded-lg border-gray-200 py-1.5 pl-3 pr-8 text-sm dark:border-gray-700 dark:bg-gray-900">
            <option value="">{{ t('assignments.allCategories') }}</option>
            <option v-for="option in data.categories" :key="option.code" :value="option.code">{{ option.name }}</option>
          </select>
        </header>
        <StatePanel v-if="metric === 'grading' && (loading || error)" class="m-5" :loading="loading" :error="error" @retry="load" />
        <div v-else class="p-5">
          <div class="mb-3 rounded-xl p-4" :class="metric === 'attendance' ? 'bg-teal-50 dark:bg-teal-500/10' : 'bg-brand-50 dark:bg-brand-500/10'">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-sm font-medium">{{ t('teacherStats.overall') }}</span>
              <span v-if="measurable(data.overall[metric])" class="text-xs tabular-nums text-gray-600 dark:text-gray-300">{{ fraction(data.overall[metric]) }}</span>
            </div>
            <template v-if="measurable(data.overall[metric])">
              <strong class="mt-1 block text-3xl font-semibold tracking-tight tabular-nums">{{ percent(data.overall[metric]) }}%</strong>
              <div class="mt-3 h-2 rounded-full bg-black/10 dark:bg-white/10">
                <div class="h-full rounded-full" :class="barColor(metric)" :style="{ width: percent(data.overall[metric]) + '%' }" />
              </div>
            </template>
            <p v-else class="mt-2 text-sm">{{ emptyLabel(data.overall[metric], metric) }}</p>
          </div>
          <ul class="divide-y divide-gray-100 dark:divide-gray-800">
            <li v-for="row in data.rows" :key="row.id" class="py-3">
              <div class="flex items-baseline justify-between gap-3 text-sm">
                <span class="min-w-0 break-words font-medium">{{ row.subject }} <span class="text-gray-500 dark:text-gray-400">· {{ row.class_group }}</span></span>
                <span v-if="measurable(row[metric])" class="shrink-0 tabular-nums">
                  <span class="mr-1.5 text-xs text-gray-500 dark:text-gray-400">{{ fraction(row[metric]) }}</span>
                  <strong class="font-semibold">{{ percent(row[metric]) }}%</strong>
                </span>
              </div>
              <div v-if="measurable(row[metric])" class="mt-2 h-2 rounded-full bg-gray-100 dark:bg-gray-800">
                <div class="h-full rounded-full" :class="barColor(metric)" :style="{ width: percent(row[metric]) + '%' }" />
              </div>
              <p v-else class="mt-1 text-xs text-gray-500 dark:text-gray-400">{{ emptyLabel(row[metric], metric) }}</p>
            </li>
          </ul>
          <div v-if="data.overall[metric].available" aria-hidden="true" class="flex justify-between border-t border-gray-200 pt-1 text-xs tabular-nums text-gray-500 dark:border-gray-700 dark:text-gray-400">
            <span>0%</span><span>50%</span><span>100%</span>
          </div>
          <p v-if="data.overall[metric].unknown_author" class="mt-4 flex gap-2 text-xs text-gray-500 dark:text-gray-400">
            <Info aria-hidden="true" class="size-4 shrink-0" />{{ t('teacherStats.unknownAuthor') }}
          </p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { CalendarDays, CalendarCheck, ClipboardCheck, Info } from 'lucide-vue-next'
import StatePanel from '@/components/analytics/StatePanel.vue'
import { getTeacherStatistics, type Fulfillment, type TeacherStatistics } from '@/api/teachers'

const props = defineProps<{ userId: number }>()
const { t, locale } = useI18n()
const metrics = ['attendance', 'grading'] as const
const periods = [null, 1, 2, 3, 4]
const quarter = ref<number | null>(null)
const category = ref('')
const data = ref<TeacherStatistics | null>(null)
const loading = ref(false)
const error = ref('')
let sequence = 0
const year = ref<string | null>(null)
type Metric = typeof metrics[number]

function measurable(value: Fulfillment) {
  return value.available > 0 && !value.missing_dates
}

function emptyLabel(value: Fulfillment, metric: Metric) {
  return t(value.missing_dates ? 'teacherStats.missingDates' : 'teacherStats.empty.' + metric)
}

function barColor(metric: Metric) {
  return metric === 'attendance' ? 'bg-teal-600 dark:bg-teal-400' : 'bg-brand-500 dark:bg-brand-400'
}

function fraction(value: Fulfillment) {
  return value.completed + ' / ' + value.available
}

function percent(metric: Fulfillment) {
  return Math.round(metric.completed / metric.available * 1000) / 10
}

async function load() {
  const request = ++sequence
  loading.value = true
  error.value = ''
  try {
    const response = await getTeacherStatistics(props.userId, quarter.value, category.value)
    if (request === sequence) {
      data.value = response.data
      year.value = response.data.year
    }
  } catch {
    if (request === sequence) error.value = t('statistics.loadError')
  } finally {
    if (request === sequence) loading.value = false
  }
}

watch([() => props.userId, quarter, locale, category], (current, previous) => {
  if (current.slice(0, 3).some((value, index) => value !== previous[index])) data.value = null
  void load()
}, { immediate: true })
</script>
