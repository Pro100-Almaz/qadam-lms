<template>
  <AdminLayout>
    <main class="mx-auto max-w-6xl space-y-5 text-gray-800 dark:text-gray-100">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-sm text-gray-500">{{ t('nav.myClass') }}</p>
          <h1 class="text-2xl font-semibold">{{ selectedGroup?.name || t('students.title') }}</h1>
        </div>
        <select v-if="homerooms.groups.length > 1" v-model="groupId" :aria-label="t('teacherDashboard.classGroup')"
          class="rounded-lg border-gray-300 text-sm dark:bg-gray-900">
          <option v-for="group in homerooms.groups" :key="group.id" :value="group.id">{{ group.name }}</option>
        </select>
      </header>
      <StatePanel v-if="homerooms.loading || homerooms.failed" :loading="homerooms.loading"
        :error="homerooms.failed ? t('common.serverError') : ''" @retry="homerooms.load" />
      <p v-else-if="!selectedGroup">{{ t('myClass.noHomeroomClass') }}</p>
      <template v-else>
        <div role="tablist" class="flex overflow-x-auto border-b border-gray-200 dark:border-gray-800">
          <StatisticsTabs id-prefix="class-records" :model-value="kind" :items="tabs" @update:model-value="selectTab" />
        </div>
        <section v-if="kind === 'grades'" id="class-records-panel" role="tabpanel" aria-labelledby="class-records-tab-grades">
          <HomeroomGrades :key="selectedGroup.id" :group="selectedGroup" />
        </section>
        <section v-else id="class-records-panel" role="tabpanel" :aria-labelledby="`class-records-tab-${kind}`"
          class="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <div class="flex flex-col gap-3 border-b border-gray-200 p-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
            <h2 class="font-semibold">{{ t('students.title') }}</h2>
            <div class="relative w-full sm:w-64">
              <Search aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <input
                v-model="search"
                type="search"
                :placeholder="t('clubs.searchStudents')"
                :aria-label="t('clubs.searchStudents')"
                class="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-sm text-gray-800 placeholder:text-gray-500 focus:border-brand-500 focus:outline-hidden focus:ring-3 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-400"
              />
            </div>
          </div>
          <StatePanel v-if="loading || failed" :loading="loading" :error="failed ? t('common.serverError') : ''" @retry="loadRoster()" />
          <p v-if="!loading && !failed && !filteredStudents.length" class="p-6 text-sm text-gray-500">{{ t('lessons.noStudents') }}</p>
          <ul class="divide-y divide-gray-200 dark:divide-gray-800">
            <li v-for="student in pageStudents" :key="student.student_id">
              <div class="flex items-center gap-3 p-4">
                <button class="flex min-w-0 flex-1 items-center gap-3 text-left" type="button"
                  :aria-expanded="expanded === student.student_id" @click="expanded = expanded === student.student_id ? null : student.student_id">
                  <ChevronRight class="size-4 shrink-0 text-gray-500" :class="{ 'rotate-90': expanded === student.student_id }" />
                  <span class="min-w-0">
                    <span class="block break-words font-medium">{{ student.name }}</span>
                    <span class="block truncate text-sm text-gray-500">
                      <span v-if="student.latest">{{ t('myClass.latest') }} · </span>{{ summary(student.latest) }}
                    </span>
                  </span>
                </button>
                <button class="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
                  type="button" :aria-label="`${t('common.add')} · ${student.name}`" @click="add(student.student_id)">
                  <Plus class="size-4" />{{ t('common.add') }}
                </button>
              </div>
              <div v-if="expanded === student.student_id" class="min-w-0 border-t border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950 sm:p-5">
                <component :is="panels[kind]" :key="`${groupId}-${kind}-${student.student_id}`"
                  ref="editors" :student-pk="student.student_id" :student-name="student.name" :can-edit="true"
                  v-bind="kind === 'wellbeing' ? { currentStates: [] } : {}" @changed="loadRoster(true)" />
              </div>
            </li>
          </ul>
          <Pagination
            v-if="filteredStudents.length > pageSize"
            v-model:current-page="page"
            :page-size="pageSize"
            :page-sizes="[pageSize]"
            :total="filteredStudents.length"
            class="border-t border-gray-200 p-4 dark:border-gray-800"
          />
        </section>
      </template>
    </main>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronRight, Plus, Search } from 'lucide-vue-next'
import HomeroomGrades from './HomeroomGrades.vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import StatisticsTabs from '@/components/analytics/StatisticsTabs.vue'
import StatePanel from '@/components/analytics/StatePanel.vue'
import Pagination from '@/components/ui/Pagination.vue'
import WellbeingTab from '@/components/students/detail/records/WellbeingTab.vue'
import AchievementsTab from '@/components/students/detail/records/AchievementsTab.vue'
import ReadingTab from '@/components/students/detail/records/ReadingTab.vue'
import { getRoster, type RecordKind, type RosterEntry } from '@/api/homeroomRecords'
import { useHomerooms } from '@/stores/homerooms'

const { t } = useI18n()
const homerooms = useHomerooms()
const panels = { wellbeing: WellbeingTab, achievements: AchievementsTab, reading: ReadingTab }
type ClassTab = RecordKind | 'grades'
const kinds: ClassTab[] = ['wellbeing', 'achievements', 'reading', 'grades']
const tabs = computed(() => kinds.map(value => ({ value, label: value === 'grades' ? t('studentGrades.title') : t(`studentDetail.page.tabs.${value}`) })))
const kind = ref<ClassTab>('wellbeing')
const groupId = ref<number>()
const selectedGroup = computed(() => homerooms.groups.find(group => group.id === groupId.value))
const expanded = ref<number | null>(null)
const search = ref('')
const rows = ref<RosterEntry[]>([])
const pageSize = 15
const page = ref(1)
const filteredStudents = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  return rows.value.filter(row => row.name.toLocaleLowerCase().includes(query))
})
const pageStudents = computed(() => {
  const start = (page.value - 1) * pageSize
  return filteredStudents.value.slice(start, start + pageSize)
})
const editors = ref<{ openAdd: () => void }[]>([])
const loading = ref(false)
const failed = ref(false)
let sequence = 0

function selectTab(value: string) {
  const tab = kinds.find(item => item === value)
  if (tab) kind.value = tab
}

function summary(entry: RosterEntry['latest']) {
  if (!entry) return t('myClass.emptyRecords')
  if ('score' in entry) return `${entry.name} · ${entry.score}/5`
  if ('title' in entry) return `${entry.title} · ${t('students.pagesRead')}: ${entry.pages_read}`
  const category = entry.category === 'additional_education' ? 'additionalEducation' : entry.category
  return [t(`students.${category}`), entry.description].filter(Boolean).join(' · ')
}

async function add(id: number) {
  expanded.value = id
  await nextTick()
  editors.value[0]?.openAdd()
}

async function loadRoster(refresh = false) {
  const request = ++sequence
  failed.value = false
  if (!refresh) rows.value = []
  loading.value = !refresh && !!groupId.value && kind.value !== 'grades'
  if (!groupId.value || kind.value === 'grades') return
  try {
    const result = await getRoster(groupId.value, kind.value)
    if (request === sequence) rows.value = result
  } catch {
    if (request === sequence) failed.value = true
  } finally {
    if (request === sequence) loading.value = false
  }
}

watch(() => homerooms.groups, groups => { groupId.value = groups[0]?.id }, { immediate: true })
watch(search, () => { page.value = 1 })
watch(() => filteredStudents.value.length, count => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(count / pageSize)))
})
watch([groupId, kind], () => {
  page.value = 1
  expanded.value = null
  loadRoster()
}, { immediate: true })
</script>
