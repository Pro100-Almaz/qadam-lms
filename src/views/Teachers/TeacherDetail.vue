<template>
  <AdminLayout>
    <div class="space-y-6">

      <Breadcrumb backTo="/teachers" :crumbs="[{ label: t('teachers.title'), to: '/teachers' }, { label: fullName }]" />

      <!-- Loading skeleton -->
      <template v-if="loading">
        <div class="flex animate-pulse items-center gap-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900" role="status" :aria-label="t('common.loading')">
          <div class="size-16 rounded-2xl bg-gray-100 dark:bg-gray-800"></div>
          <div class="space-y-2"><div class="h-5 w-36 rounded bg-gray-100 dark:bg-gray-800"></div><div class="h-3 w-20 rounded bg-gray-100 dark:bg-gray-800"></div></div>
        </div>
      </template>

      <!-- Error state -->
      <template v-else-if="error">
        <div class="rounded-xl border border-error-200 bg-error-50 px-6 py-10 text-center dark:border-error-500/20 dark:bg-error-500/10">
          <AlertCircle class="mx-auto mb-3 h-10 w-10 text-error-500 dark:text-error-400" />
          <p class="text-sm font-medium text-error-700 dark:text-error-400">{{ error }}</p>
          <button
            @click="fetchTeacher"
            class="mt-4 inline-flex items-center gap-2 rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white hover:bg-error-600"
          >
            <RefreshCw class="h-4 w-4" />
            {{ t('common.back') }}
          </button>
        </div>
      </template>

      <!-- Main content -->
      <template v-else-if="teacher">

        <header class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
          <div class="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div class="flex min-w-0 items-center gap-4">
              <div class="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl text-xl font-semibold sm:size-20" :class="avatarColorClass">
                <img v-if="teacher.user.avatar" :src="teacher.user.avatar" alt="" class="size-full object-cover" />
                <span v-else aria-hidden="true">{{ initials }}</span>
              </div>
              <div class="min-w-0">
                <h1 class="break-words text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">{{ fullName }}</h1>
                <div class="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <span class="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{{ teacher.user.role_display }}</span>
                  <span v-if="teacher.occupation">{{ teacher.occupation }}</span>
                </div>
              </div>
            </div>
            <div class="flex gap-2">
              <a v-if="teacher.user.email" :href="`mailto:${teacher.user.email}`" class="profile-action">
                <Mail aria-hidden="true" class="size-4" />{{ t('teachers.email') }}
              </a>
              <a v-if="teacher.user.phone_number" :href="`tel:${teacher.user.phone_number}`" class="profile-action">
                <Phone aria-hidden="true" class="size-4" />{{ t('teachers.phone') }}
              </a>
            </div>
          </div>
          <div v-if="auth.isAdmin" role="tablist" class="flex gap-2 border-t border-gray-100 px-3 sm:px-5 dark:border-gray-800">
            <StatisticsTabs v-model="tab" id-prefix="teacher" :items="tabs" />
          </div>
        </header>
        <div id="teacher-panel" :role="auth.isAdmin ? 'tabpanel' : undefined" :aria-labelledby="auth.isAdmin ? 'teacher-tab-' + tab : undefined">
        <TeacherStatistics v-if="auth.isAdmin && tab === 'statistics'" :user-id="teacher.user.id" />
        <!-- ─── Two-column layout ─────────────────────────────────────── -->
        <div v-else class="grid grid-cols-1 gap-6 lg:grid-cols-5">

          <!-- Left column (60%) -->
          <div class="order-2 min-w-0 space-y-6 lg:order-1 lg:col-span-3">

            <!-- Subjects card -->
            <div class="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <div class="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <div class="flex items-center gap-2">
                  <BookOpen class="h-4 w-4 text-indigo-500" />
                  <h2 class="text-sm font-semibold text-gray-800 dark:text-white/90">
                    {{ t('teachers.subjects') }}
                  </h2>
                </div>
                <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-white/10 dark:text-gray-300">
                  {{ teacher.subjects.length }}
                </span>
              </div>

              <div class="p-6">
                <div
                  v-if="teacher.subjects.length === 0"
                  class="py-6 text-center text-sm text-gray-400 dark:text-gray-500"
                >
                  {{ t('common.noData') }}
                </div>
                <div v-else class="flex flex-wrap gap-3">
                  <router-link
                    v-for="subject in teacher.subjects"
                    :key="subject.id"
                    :to="`/subjects/${subject.id}`"
                    class="group flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-gray-700 dark:bg-white/5 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10"
                  >
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-medium text-gray-800 group-hover:text-indigo-700 dark:text-white/90 dark:group-hover:text-indigo-300">
                        {{ subject.name }}
                      </p>
                      <div class="mt-1 flex flex-wrap items-center gap-1.5">
                        <!-- Language badge -->
                        <span :class="languageBadgeClass(subject.language_group)">
                          {{ formatLanguageGroup(subject.language_group, t) }}
                        </span>
                        <!-- Status badge -->
                        <span :class="statusBadgeClass(subject.status)">
                          {{ subjectStatusLabel(subject.status) }}
                        </span>
                      </div>
                    </div>
                    <ChevronRight class="h-4 w-4 shrink-0 text-gray-400 group-hover:text-indigo-500" />
                  </router-link>
                </div>
              </div>
            </div>

            <!-- Assignments card -->
            <div class="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <div class="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <div class="flex items-center gap-2">
                  <ClipboardList class="h-4 w-4 text-purple-500" />
                  <h2 class="text-sm font-semibold text-gray-800 dark:text-white/90">
                    {{ t('teachers.assignments') }}
                  </h2>
                </div>
                <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-white/10 dark:text-gray-300">
                  {{ teacher.assignments.length }}
                </span>
              </div>

              <div class="max-w-full overflow-x-auto custom-scrollbar">
                <div
                  v-if="teacher.assignments.length === 0"
                  class="px-6 py-6 text-center text-sm text-gray-400 dark:text-gray-500"
                >
                  {{ t('common.noData') }}
                </div>
                <table v-else class="w-full min-w-[640px]">
                  <thead>
                    <tr class="border-b border-gray-100 dark:border-gray-800">
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {{ t('subjects.name') }}
                      </th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {{ t('teachers.classGroup') }}
                      </th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {{ t('teachers.role') }}
                      </th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {{ t('teachers.quarter') }}
                      </th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {{ t('teachers.gradingStrategy') }}
                      </th>
                      <th class="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {{ t('common.actions') }}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="assignment in teacher.assignments"
                      :key="assignment.id"
                      class="border-b border-gray-100 last:border-0 dark:border-gray-800"
                    >
                      <td class="px-5 py-4">
                        <p class="text-sm font-medium text-gray-800 dark:text-white/90">
                          {{ assignment.offering.subject.name }}
                        </p>
                        <p class="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                          {{ assignment.offering.academic_year?.year || assignment.offering.academic_year }}
                        </p>
                      </td>
                      <td class="px-5 py-4">
                        <span class="inline-flex items-center rounded-lg bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:bg-white/10 dark:text-gray-300">
                          {{ assignment.offering.class_group?.display_name || '—' }}
                        </span>
                      </td>
                      <td class="px-5 py-4">
                        <span class="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                          {{ assignment.role }}
                        </span>
                      </td>
                      <td class="px-5 py-4">
                        <span class="whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                          {{ formatTeachingAssignmentQuarter(assignment, t('teachers.noQuarterAssigned')) }}
                        </span>
                      </td>
                      <td class="px-5 py-4">
                        <span class="text-sm text-gray-600 dark:text-gray-400">
                          {{ assignment.offering.grading_strategy || '—' }}
                        </span>
                      </td>
                      <td class="px-5 py-4 text-right">
                        <button
                          type="button"
                          class="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-white/5"
                          :aria-label="t('common.edit')"
                          @click="openAssignmentEditor(assignment)"
                        >
                          <Pencil class="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          <!-- Right column (40%) -->
          <div class="order-1 min-w-0 space-y-6 lg:order-2 lg:col-span-2">

            <!-- Personal information card -->
            <div class="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <div class="flex items-center gap-2 border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <User class="h-4 w-4 text-teal-500" />
                <h2 class="text-sm font-semibold text-gray-800 dark:text-white/90">
                  {{ t('teachers.personalInfo') }}
                </h2>
              </div>
              <div class="divide-y divide-gray-100 dark:divide-gray-800">
                <div class="flex items-start justify-between gap-4 px-6 py-3.5">
                  <span class="text-sm text-gray-500 dark:text-gray-400">{{ t('teachers.email') }}</span>
                  <a
                    v-if="teacher.user.email"
                    :href="`mailto:${teacher.user.email}`"
                    class="min-w-0 break-all text-right text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {{ teacher.user.email }}
                  </a>
                  <span v-else class="text-sm text-gray-400 dark:text-gray-600">—</span>
                </div>
                <div class="flex items-start justify-between gap-4 px-6 py-3.5">
                  <span class="text-sm text-gray-500 dark:text-gray-400">{{ t('teachers.phone') }}</span>
                  <a
                    v-if="teacher.user.phone_number"
                    :href="`tel:${teacher.user.phone_number}`"
                    class="text-right text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {{ teacher.user.phone_number }}
                  </a>
                  <span v-else class="text-sm text-gray-400 dark:text-gray-600">—</span>
                </div>
                <div class="flex items-start justify-between gap-4 px-6 py-3.5">
                  <span class="text-sm text-gray-500 dark:text-gray-400">{{ t('teachers.dateOfBirth') }}</span>
                  <span class="text-right text-sm font-medium text-gray-800 dark:text-white/90">
                    {{ formattedDob || '—' }}
                  </span>
                </div>
                <div class="flex items-start justify-between gap-4 px-6 py-3.5">
                  <span class="shrink-0 text-sm text-gray-500 dark:text-gray-400">{{ t('teachers.address') }}</span>
                  <span class="max-w-[180px] text-right text-sm font-medium text-gray-800 dark:text-white/90">
                    {{ teacher.user.address || '—' }}
                  </span>
                </div>
                <div class="flex items-start justify-between gap-4 px-6 py-3.5">
                  <span class="text-sm text-gray-500 dark:text-gray-400">{{ t('teachers.school') }}</span>
                  <span class="max-w-[180px] text-right text-sm font-medium text-gray-800 dark:text-white/90">
                    {{ teacher.user.school || '—' }}
                  </span>
                </div>
              </div>
            </div>

            <dl class="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div v-for="fact in employmentFacts" :key="fact.key">
                <dt class="text-xs text-gray-500 dark:text-gray-400">{{ t('teachers.' + fact.key) }}</dt>
                <dd class="mt-1 break-words text-sm font-semibold text-gray-800 dark:text-gray-100">{{ fact.value }}</dd>
              </div>
            </dl>

          </div>
        </div>
        </div>
      </template>

      <Teleport to="body">
        <div
          v-if="assignmentTarget"
          class="fixed inset-0 z-[100000] flex items-center justify-center bg-black/50 p-4"
          @click.self="assignmentTarget = null"
        >
          <form
            class="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900"
            @submit.prevent="saveAssignment"
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <h3 class="text-lg font-semibold text-gray-800 dark:text-white/90">{{ t('teachers.assignments') }}</h3>
                <p class="mt-1 text-sm text-warning-700 dark:text-warning-400">{{ t('teachers.replaceTeacherWarning') }}</p>
              </div>
              <button type="button" class="text-gray-400" @click="assignmentTarget = null">×</button>
            </div>

            <label class="block text-sm text-gray-700 dark:text-gray-300">
              {{ t('teachers.title') }}
              <select v-model.number="assignmentDraft.teacher" class="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900">
                <option v-for="option in teacherOptions" :key="option.id" :value="option.id">{{ teacherOptionName(option) }}</option>
              </select>
            </label>

            <label class="block text-sm text-gray-700 dark:text-gray-300">
              {{ t('teachers.quarter') }}
              <select v-model="assignmentDraft.quarter" class="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-900">
                <option value="">{{ t('teachers.noQuarterAssigned') }}</option>
                <option v-for="value in [1, 2, 3, 4]" :key="value" :value="String(value)">Q{{ value }}</option>
              </select>
            </label>

            <p v-if="assignmentError" class="text-sm text-error-600 dark:text-error-400">{{ assignmentError }}</p>
            <div class="flex justify-end gap-3">
              <button type="button" class="rounded-lg border border-gray-300 px-4 py-2 text-sm" @click="assignmentTarget = null">{{ t('common.cancel') }}</button>
              <button type="submit" :disabled="assignmentSaving" class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{{ t('common.save') }}</button>
            </div>
          </form>
        </div>
      </Teleport>

    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { formatLanguageGroup } from '@/utils/subjectLanguage'
import { formatTeachingAssignmentQuarter } from '@/utils/teachingAssignments'
import {
  BookOpen,
  ClipboardList,
  User,
  Phone,
  Mail,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Pencil,
} from 'lucide-vue-next'
import StatisticsTabs from '@/components/analytics/StatisticsTabs.vue'
import TeacherStatistics from './TeacherStatistics.vue'
import { useAuthStore } from '@/stores/auth'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import Breadcrumb from '@/components/ui/Breadcrumb.vue'
import { getTeacherDetailApi, getTeachersApi } from '@/api/teachers'
import { getTeachingAssignmentsApi, updateTeachingAssignmentApi } from '@/api/teachingAssignments'
import type { Teacher, TeacherAssignment, TeacherDetail } from '@/types/teacher'
import type { Quarter } from '@/types/teachingAssignment'
import { isForbiddenError } from '@/utils/apiErrors'
import { useToast } from '@/composables/useToast'
import type { LanguageGroup, SubjectStatus } from '@/types/subject'
import { currentIntlLocale } from '@/i18n'

const { t } = useI18n()
const auth = useAuthStore()
const tab = ref('personal')
const tabs = computed(() => [
  { value: 'personal', label: t('studentDetail.page.tabs.personalInfo') },
  { value: 'statistics', label: t('statistics.button') },
])
const employmentFacts = computed(() => [
  { key: 'workingHours', value: teacher.value?.working_hours ?? '—' },
  { key: 'employmentType', value: employmentTypeLabel.value },
  { key: 'academicDegree', value: teacher.value?.academic_degree || '—' },
  { key: 'gender', value: genderLabel.value },
])
const route = useRoute()
const router = useRouter()
const toast = useToast()

const teacher = ref<TeacherDetail | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const teacherOptions = ref<Teacher[]>([])
const assignmentTarget = ref<TeacherAssignment | null>(null)
const assignmentSaving = ref(false)
const assignmentError = ref('')
const assignmentDraft = ref({ teacher: 0, quarter: '' })

// ─── Fetch ────────────────────────────────────────────────────────────────────

let detailRequest = 0

async function fetchTeacher() {
  const requestId = ++detailRequest
  loading.value = true
  error.value = null
  try {
    const userId = Number(route.params.userId)
    const { data } = await getTeacherDetailApi(userId)
    if (requestId === detailRequest) teacher.value = data
  } catch {
    if (requestId === detailRequest) error.value = t('common.noData')
  } finally {
    if (requestId === detailRequest) loading.value = false
  }
}

watch(() => route.params.userId, () => {
  tab.value = 'personal'
  assignmentTarget.value = null
  void fetchTeacher()
}, { immediate: true })

onMounted(() => {
  getTeachersApi().then(({ data }) => { teacherOptions.value = data }).catch(() => { teacherOptions.value = [] })
})

function teacherOptionName(option: Teacher): string {
  return `${option.user.last_name} ${option.user.first_name}`.trim() || option.user.username
}

function openAssignmentEditor(assignment: TeacherAssignment) {
  assignmentTarget.value = assignment
  assignmentDraft.value = {
    teacher: assignment.teacher,
    quarter: assignment.quarter === null ? '' : String(assignment.quarter),
  }
  assignmentError.value = ''
}

async function saveAssignment() {
  const target = assignmentTarget.value
  if (!target || assignmentSaving.value) return
  assignmentSaving.value = true
  assignmentError.value = ''
  const quarter = assignmentDraft.value.quarter === ''
    ? null
    : Number(assignmentDraft.value.quarter) as Quarter
  try {
    const quarterChanged = quarter !== target.quarter
    if (quarter !== null && quarterChanged) {
      const { data } = await getTeachingAssignmentsApi({
        academic_year: target.offering.academic_year.id,
        class_group: target.offering.class_group.id,
        subject: target.offering.subject.id,
        quarter,
      })
      if (data.some(row => row.id === target.offering.id && row.quarter === quarter)) {
        assignmentError.value = t('teachers.duplicateOfferingQuarter')
        return
      }
    }
    await updateTeachingAssignmentApi(target.id, {
      teacher: assignmentDraft.value.teacher,
      quarter,
    })
    assignmentTarget.value = null
    toast.success(t('teachers.assignmentUpdated'))
    await fetchTeacher()
  } catch (saveError) {
    assignmentError.value = isForbiddenError(saveError)
      ? t('permissions.outsideTeachingPeriod')
      : t('common.noData')
  } finally {
    assignmentSaving.value = false
  }
}

// ─── Computed helpers ─────────────────────────────────────────────────────────

const fullName = computed(() => {
  if (!teacher.value) return ''
  const { last_name, first_name } = teacher.value.user
  return `${last_name} ${first_name}`.trim()
})

const initials = computed(() => {
  if (!teacher.value) return ''
  const first = teacher.value.user.first_name?.[0] || ''
  const last = teacher.value.user.last_name?.[0] || ''
  return (last + first).toUpperCase()
})

const avatarColors = [
  'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300',
  'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300',
  'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
  'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
  'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300',
]

const avatarColorClass = computed(() => {
  if (!teacher.value) return avatarColors[0]
  return avatarColors[teacher.value.user.id % avatarColors.length]
})

const employmentTypeLabel = computed(() => {
  if (!teacher.value) return '—'
  const map: Record<string, string> = {
    full_time: t('teachers.fullTime'),
    part_time: t('teachers.partTime'),
  }
  return map[teacher.value.employment_type] ?? teacher.value.employment_type ?? '—'
})

const genderLabel = computed(() => {
  if (!teacher.value) return '—'
  const map: Record<string, string> = {
    M: t('teachers.male'),
    F: t('teachers.female'),
    male: t('teachers.male'),
    female: t('teachers.female'),
  }
  return map[teacher.value.gender] ?? teacher.value.gender ?? '—'
})

const formattedDob = computed(() => {
  const dob = teacher.value?.user.date_of_birth
  if (!dob) return null
  try {
    return new Date(dob).toLocaleDateString(currentIntlLocale(), {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  } catch {
    return dob
  }
})

// ─── Badge helpers ────────────────────────────────────────────────────────────

function languageBadgeClass(lang: LanguageGroup): string {
  const map: Record<LanguageGroup, string> = {
    kaz: 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    rus: 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
    eng: 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300',
  }
  return map[lang] ?? 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-400'
}

function statusBadgeClass(status: SubjectStatus): string {
  const map: Record<SubjectStatus, string> = {
    active:   'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400',
    archived: 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400',
    disabled: 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-400',
    planned:  'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-400',
  }
  return map[status] ?? 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-500'
}

function subjectStatusLabel(status: SubjectStatus): string {
  const map: Record<SubjectStatus, string> = {
    active:   t('subjects.statusActive'),
    archived: t('subjects.archive'),
    disabled: t('subjects.statusDisabled'),
    planned:  t('subjects.statusPlanned'),
  }
  return map[status] ?? status
}
</script>

<style scoped>
.profile-action {
  display: inline-flex;
  align-items: center;
  gap: .5rem;
  padding: .55rem .85rem;
  border: 1px solid var(--color-gray-200);
  border-radius: .6rem;
  font-size: .875rem;
  color: var(--color-gray-700);
}
.profile-action:hover { border-color: var(--color-brand-400); color: var(--color-brand-600); }
:global(.dark .profile-action) { border-color: var(--color-gray-700); color: var(--color-gray-200); }
</style>
