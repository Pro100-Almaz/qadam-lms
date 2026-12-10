<template>
  <div class="space-y-5 text-gray-800 dark:text-gray-100">
    <div v-if="!metricOnly" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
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
    <template v-else>
      <div v-if="data.rows.length > 1" role="group" :aria-label="t('teacherStats.sort.label')"
        class="flex flex-wrap items-center gap-1.5">
        <span class="mr-1 text-sm text-gray-500 dark:text-gray-400">{{ t('teacherStats.sort.label') }}</span>
        <button v-for="option in visibleSortOptions" :key="option.key" type="button"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm focus-visible:outline-brand-500"
          :class="sort.key === option.key
            ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'"
          :aria-pressed="sort.key === option.key" @click="toggleSort(option.key)">
          {{ t(option.label) }}
          <component :is="sort.key !== option.key ? ArrowUpDown : sort.descending ? ArrowDown : ArrowUp"
            aria-hidden="true" class="size-3.5 shrink-0" />
          <span v-if="sort.key === option.key" class="sr-only">
            {{ t(sort.descending ? 'teacherStats.sort.descending' : 'teacherStats.sort.ascending') }}
          </span>
        </button>
      </div>
      <div class="grid gap-5" :class="{ 'xl:grid-cols-2 xl:gap-y-0': !metricOnly }"
        :style="{ '--list-rows': Math.max(1, data.rows.length), '--card-rows': Math.max(1, data.rows.length) + 3 }">
        <section v-for="metric in visibleMetrics" :key="metric" class="min-w-0 overflow-hidden rounded-2xl xl:row-span-(--card-rows) xl:grid xl:grid-rows-subgrid border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
          <header class="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <div class="flex items-center gap-2.5">
              <div class="grid size-9 shrink-0 place-items-center rounded-xl"
                :class="metric === 'attendance' ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'">
                <component :is="metric === 'attendance' ? CalendarCheck : ClipboardCheck" aria-hidden="true" class="size-5" />
              </div>
              <h3 class="font-semibold">{{ t('teacherStats.' + metric) }}</h3>
            </div>
            <div v-if="metric === 'grading' && !metricOnly" class="w-full min-w-0 sm:w-48">
              <SelectMenu
                v-model="category"
                :options="categoryOptions"
                :placeholder="t('assignments.allCategories')"
                :aria-label="t('assignments.category')"
                clearable
                :clear-label="t('assignments.allCategories')"
              />
            </div>
          </header>
          <StatePanel v-if="metric === 'grading' && (loading || error)" class="m-5 self-start xl:row-start-2 xl:row-end-[-1]" :loading="loading" :error="error" @retry="load" />
          <template v-else>
            <div class="mx-5 mt-5 mb-3 rounded-xl p-4" :class="metric === 'attendance' ? 'bg-teal-50 dark:bg-teal-500/10' : 'bg-brand-50 dark:bg-brand-500/10'">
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
            <ul class="mx-5 xl:row-span-(--list-rows) xl:grid xl:grid-rows-subgrid divide-y divide-gray-100 dark:divide-gray-800">
              <li v-for="row in sortedRows" :key="row.id" class="flex min-w-0 flex-col py-3">
                <div class="mb-auto flex items-baseline justify-between gap-3 text-sm">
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
            <div aria-hidden="true" class="mx-5 mb-5">
              <div v-if="data.overall[metric].available" class="flex justify-between border-t border-gray-200 pt-1 text-xs tabular-nums text-gray-500 dark:border-gray-700 dark:text-gray-400">
                <span>0%</span><span>50%</span><span>100%</span>
              </div>
            </div>
          </template>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, CalendarCheck, ClipboardCheck } from 'lucide-vue-next'
import { currentIntlLocale } from '@/i18n'
import StatePanel from '@/components/analytics/StatePanel.vue'
import SelectMenu from '@/components/ui/SelectMenu.vue'
import { getTeacherStatistics, type Fulfillment, type TeacherStatistics } from '@/api/teachers'

const props = defineProps<{
  userId: number
  metricOnly?: Metric
  initialQuarter?: number | null
  initialCategory?: string
}>()
const { t, locale } = useI18n()
const metrics = ['attendance', 'grading'] as const
const visibleMetrics = computed(() => props.metricOnly ? [props.metricOnly] : metrics)
const periods = [null, 1, 2, 3, 4]
const quarter = ref<number | null>(props.initialQuarter ?? null)
const category = ref<string | number | null>(props.initialCategory || null)
const data = ref<TeacherStatistics | null>(null)
const categoryOptions = computed(() =>
  data.value?.categories.map(({ code, name }) => ({ value: code, label: name })) ?? [],
)
const loading = ref(false)
const error = ref('')
let sequence = 0
const year = ref<string | null>(null)
type Metric = typeof metrics[number]

const sortOptions = [
  { key: 'class_group', label: 'assignments.classGroup' },
  { key: 'subject', label: 'assignments.subject' },
  { key: 'attendance', label: 'teacherStats.sort.attendance' },
  { key: 'grading', label: 'teacherStats.sort.grading' },
] as const
const visibleSortOptions = computed(() => sortOptions.filter(({ key }) =>
  !props.metricOnly || key === 'class_group' || key === 'subject' || key === props.metricOnly,
))
watch(() => props.metricOnly, () => { sort.value = { key: 'subject', descending: false } })
type SortKey = typeof sortOptions[number]['key']
const sort = ref<{ key: SortKey; descending: boolean }>({ key: 'subject', descending: false })

function toggleSort(key: SortKey) {
  const descending = sort.value.key === key ? !sort.value.descending : key === 'attendance' || key === 'grading'
  sort.value = { key, descending }
}

const sortedRows = computed(() => {
  const { key, descending } = sort.value
  const direction = descending ? -1 : 1
  const { compare } = new Intl.Collator(currentIntlLocale(), { numeric: true, sensitivity: 'base' })
  return [...(data.value?.rows ?? [])].sort((a, b) => {
    let order = 0
    if (key === 'class_group' || key === 'subject') {
      order = compare(a[key], b[key])
    } else {
      const left = a[key]
      const right = b[key]
      const hasLeft = measurable(left)
      const hasRight = measurable(right)
      if (hasLeft !== hasRight) return hasLeft ? -1 : 1
      if (hasLeft) order = left.completed / left.available - right.completed / right.available
    }
    return order * direction || compare(a.subject, b.subject) || compare(a.class_group, b.class_group) || a.id - b.id
  })
})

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
    const response = await getTeacherStatistics(props.userId, quarter.value, String(category.value ?? ''))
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
