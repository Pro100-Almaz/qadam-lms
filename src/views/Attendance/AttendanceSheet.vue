<template>
  <AdminLayout>
    <!-- Role mismatch -->
    <div v-if="!canView" class="flex flex-col items-center justify-center gap-4 py-24">
      <div class="flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-500/10">
        <ShieldAlert class="h-8 w-8 text-orange-500" />
      </div>
      <p class="text-base font-medium text-gray-800 dark:text-white/90">
        {{ t('attendance.teachersOnly') }}
      </p>
    </div>

    <!-- Initial load -->
    <div v-else-if="classesLoading" class="flex items-center justify-center py-24">
      <Loader2 class="h-7 w-7 animate-spin text-brand-500" />
    </div>

    <div v-else-if="loadError" class="flex flex-col items-center justify-center gap-4 py-24">
      <div class="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/10">
        <AlertCircle class="h-8 w-8 text-red-500" />
      </div>
      <p class="text-base font-medium text-gray-800 dark:text-white/90">{{ loadError }}</p>
    </div>

    <div v-else class="min-w-0 space-y-4 sm:space-y-5">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-xl font-bold text-gray-800 dark:text-white/90">{{ t('attendance.title') }}</h1>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{{ t('attendance.subtitle') }}</p>
        </div>
        <!-- The registers behind this sheet, read back: the class's grid lesson
             by lesson, or the whole class group ranked. Both name every student,
             which this page's own role gate already allows for. -->
        <StatisticsButton
          v-if="classrooms.length"
          kind="attendance"
          :offerings="statisticsOfferings"
          :class-groups="statisticsClassGroups"
          :default-class-group-id="classroomId"
          :offerings-loading="sheetLoading"
        />
      </div>

      <AttendanceToolbar
        :classrooms="classrooms"
        :classroom-id="classroomId"
        :quarters="quarters"
        :quarter="selectedQuarter"
        :period="period"
        :weeks="weeks"
        :week-id="weekId"
        :calendar-locale="calendarLocale"
        @update:classroom-id="classroomId = $event"
        @update:quarter="onQuarterChange"
        @update:period="onPeriodChange"
        @update:week-id="weekId = $event"
        @shift-week="shiftWeek"
        @go-to-today="goToToday"
      />

      <div
        v-if="!classrooms.length"
        class="rounded-xl border border-gray-200 bg-white px-5 py-16 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
      >
        {{ t('attendance.noClasses') }}
      </div>

      <template v-else>
        <!-- Day summary -->
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('attendance.students') }}</p>
            <p class="mt-1 text-xl font-semibold text-gray-800 dark:text-white/90">{{ students.length }}</p>
          </div>
          <div class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('attendance.weekRange') }}</p>
            <p class="mt-1 text-sm font-semibold text-gray-800 dark:text-white/90">
              {{ selectedWeek ? formatWeekRange(selectedWeek, calendarLocale) : '—' }}
            </p>
          </div>
          <div class="rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-500/20 dark:bg-success-500/10">
            <p class="text-xs text-success-700 dark:text-success-400">{{ t('attendance.markedPresent') }}</p>
            <p class="mt-1 text-xl font-semibold text-success-700 dark:text-success-400">{{ dayPresentCount }}</p>
          </div>
          <div class="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
            <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('attendance.dayRate') }}</p>
            <p class="mt-1 text-xl font-semibold text-gray-700 dark:text-gray-300">{{ dayRate }}%</p>
          </div>
        </div>

        <!-- Day tabs -->
        <div class="grid grid-cols-5 gap-1 rounded-xl border border-gray-200 bg-white p-1 sm:p-1.5 dark:border-gray-800 dark:bg-gray-900">
          <button
            v-for="day in schoolDays"
            :key="day"
            type="button"
            :class="[
              'flex min-h-11 min-w-0 flex-col items-center justify-center rounded-lg px-1 py-2 text-sm transition sm:px-3',
              day === selectedDay
                ? 'bg-brand-600 text-white shadow-theme-xs'
                : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800',
            ]"
            :aria-pressed="day === selectedDay"
            @click="selectedDay = day"
          >
            <span class="font-medium capitalize">{{ weekdayName(day) }}</span>
            <span :class="['text-xs', day === selectedDay ? 'text-white/80' : 'text-gray-400']">
              {{ formatDayMonth(day) }}
            </span>
          </button>
        </div>

        <!-- Attendance sheet -->
        <div class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <div class="flex flex-col gap-3 border-b border-gray-200 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-4 dark:border-gray-800">
            <h2 class="flex min-w-0 flex-wrap items-center gap-2 text-base font-semibold text-gray-800 dark:text-white/90">
              {{ selectedClassroom?.display_name }}
              <span
                v-if="hasUnsavedChanges"
                class="rounded-full bg-warning-50 px-2 py-0.5 text-[11px] font-medium text-warning-700 dark:bg-warning-500/10 dark:text-warning-400"
              >
                {{ t('attendance.unsaved') }}
              </span>
            </h2>
            <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                :disabled="!canMark"
                class="min-h-11 rounded-lg border border-gray-300 px-2 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 sm:min-h-9 sm:px-3 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                @click="setAllForDay(true)"
              >
                {{ t('attendance.markAll') }}
              </button>
              <button
                type="button"
                :disabled="!canMark"
                class="min-h-11 rounded-lg border border-gray-300 px-2 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 sm:min-h-9 sm:px-3 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                @click="setAllForDay(false)"
              >
                {{ t('attendance.clearAll') }}
              </button>
              <button
                type="button"
                :disabled="!canSubmit"
                class="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
                @click="submitDay"
              >
                <Loader2 v-if="submitting" class="h-4 w-4 animate-spin" />
                <Check v-else class="h-4 w-4" />
                {{ t('attendance.submit') }}
              </button>
            </div>
          </div>

          <div v-if="sheetLoading" class="flex min-h-52 items-center justify-center">
            <Loader2 class="h-6 w-6 animate-spin text-brand-500" />
          </div>

          <div
            v-else-if="sheetError"
            class="flex flex-col items-center justify-center gap-3 px-5 py-16 text-center"
          >
            <CircleAlert class="h-7 w-7 text-red-500" />
            <p class="text-sm text-gray-600 dark:text-gray-300">{{ sheetError }}</p>
            <button
              type="button"
              class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              @click="reloadSheet"
            >
              {{ t('attendance.retry') }}
            </button>
          </div>

          <div
            v-else-if="!students.length"
            class="px-5 py-16 text-center text-sm text-gray-500 dark:text-gray-400"
          >
            {{ t('attendance.noStudents') }}
          </div>

          <!-- Holiday weeks sit outside every quarter, so no schedule applies. -->
          <div
            v-else-if="selectedQuarter === null"
            class="px-5 py-16 text-center text-sm text-gray-500 dark:text-gray-400"
          >
            {{ t('attendance.noQuarter') }}
          </div>

          <div
            v-else-if="!scheduledLessons.length"
            class="px-5 py-16 text-center text-sm text-gray-500 dark:text-gray-400"
          >
            {{ t('attendance.noLessons') }}
          </div>

          <div v-else role="region" :aria-label="t('attendance.title')" tabindex="0" class="max-w-full overflow-x-auto overscroll-x-contain custom-scrollbar focus-visible:outline-brand-500">
            <table class="w-full border-collapse xl:min-w-[900px]">
              <colgroup class="hidden xl:table-column-group">
                <col />
                <col
                  v-for="index in displayColumnCount"
                  :key="index"
                  :style="columnWidth ? { width: columnWidth } : undefined"
                />
                <col />
              </colgroup>
              <thead>
                <tr class="border-b border-gray-200 dark:border-gray-800">
                  <th
                    class="sticky left-0 z-10 border-r border-gray-100 bg-gray-50 px-2 py-3 sm:px-3 xl:px-5 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400"
                  >
                    {{ t('attendance.studentsColumn') }}
                  </th>
                  <!-- One column per lesson actually scheduled that day, in time order. -->
                  <th
                    v-for="lesson in dayLessons"
                    :key="lesson.sessionId"
                    :class="[
                      'min-w-24 border-l xl:min-w-[112px] border-gray-100 px-2 py-2 text-center text-[11px] font-medium text-gray-500 dark:border-gray-800 dark:text-gray-400',
                      lesson.editable ? 'bg-gray-50 dark:bg-gray-800/60' : 'bg-gray-100/70 dark:bg-gray-800/30',
                    ]"
                  >
                    <span
                      class="block whitespace-nowrap text-xs font-semibold tabular-nums text-gray-600 dark:text-gray-300"
                    >
                      {{ formatTimeRange(lesson.timeStart, lesson.timeEnd) }}
                    </span>
                    <span
                      class="mx-auto mt-0.5 block max-w-28 break-words whitespace-normal text-[11px] xl:max-w-none xl:truncate font-normal text-gray-500 dark:text-gray-400"
                      :title="lesson.subjectName"
                    >
                      {{ lesson.subjectName || '—' }}
                    </span>
                    <!-- Only part of the class sits in this one; the column says whose. -->
                    <span
                      v-if="lesson.groupName"
                      class="mx-auto mt-0.5 block max-w-28 break-words whitespace-normal text-[10px] xl:max-w-none xl:truncate font-medium text-brand-600 dark:text-brand-400"
                      :title="lesson.groupName"
                    >
                      {{ lesson.groupName }}
                    </span>
                    <!-- Marking "all" of a single student is just marking them. -->
                    <input
                      v-if="lesson.editable && lessonStudents(lesson).length > 1"
                      type="checkbox"
                      class="mt-1.5 size-6 rounded xl:size-3.5 border-gray-300 text-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900"
                      :checked="isColumnFull(lesson)"
                      :disabled="submitting"
                      :aria-label="`${t('attendance.markColumn')} ${lesson.subjectName}`"
                      @change="toggleColumn(lesson, ($event.target as HTMLInputElement).checked)"
                    />
                    <!-- Keeps every header the same height with or without a checkbox. -->
                    <span v-else class="mt-1.5 block h-3.5" aria-hidden="true"></span>
                  </th>
                  <!-- Blank slots that hold the grid's shape; see MIN_COLUMNS. -->
                  <th
                    v-for="index in fillerColumns"
                    :key="`filler-${index}`"
                    aria-hidden="true"
                    class="hidden border-l border-gray-100 xl:table-cell bg-gray-50 dark:border-gray-800 dark:bg-gray-800/60"
                  ></th>
                  <th
                    class="border-l border-gray-100 bg-gray-50 px-3 py-3 text-center text-[11px] font-medium uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-400"
                  >
                    {{ t('attendance.total') }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="student in students"
                  :key="student.student_id"
                  class="border-b border-gray-100 last:border-0 hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-gray-800/40"
                >
                  <td class="sticky left-0 z-10 border-r border-gray-100 bg-white px-2 py-1.5 sm:px-3 xl:px-5 xl:py-2.5 dark:border-gray-800 dark:bg-gray-900">
                    <div class="flex w-[clamp(7rem,36vw,13rem)] items-center gap-1 xl:w-auto xl:gap-3">
                      <!-- One markable lesson is not a row to mark; the cell itself is. -->
                      <input
                        v-if="editableLessonsOf(student.student_id).length > 1"
                        type="checkbox"
                        class="size-6 shrink-0 cursor-pointer xl:size-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900"
                        :checked="isRowFull(student.student_id)"
                        :disabled="submitting"
                        :aria-label="`${t('attendance.markRow')} ${student.full_name}`"
                        :title="t('attendance.markRow')"
                        @change="toggleRow(student.student_id, ($event.target as HTMLInputElement).checked)"
                      />
                      <!-- Keeps the names in one line with or without a checkbox. -->
                      <span v-else class="hidden size-4 shrink-0 xl:block" aria-hidden="true"></span>
                      <img
                        v-if="student.avatar"
                        :src="student.avatar"
                        :alt="student.full_name"
                        class="hidden size-8 shrink-0 rounded-full object-cover xl:block"
                      />
                      <span
                        v-else
                        class="hidden size-8 shrink-0 items-center justify-center xl:flex rounded-full bg-brand-50 text-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                      >
                        {{ initials(student.full_name) }}
                      </span>
                      <span class="min-w-0 wrap-anywhere text-sm leading-snug font-medium text-gray-800 xl:whitespace-nowrap dark:text-white/90">
                        {{ student.full_name }}
                      </span>
                    </div>
                  </td>
                  <td
                    v-for="lesson in dayLessons"
                    :key="lesson.sessionId"
                    :class="[
                      'border-l border-gray-100 px-2 py-1 text-center xl:py-2.5 dark:border-gray-800',
                      attends(lesson, student.student_id) && isPresent(lesson.sessionId, student.student_id)
                        ? 'bg-success-50/60 dark:bg-success-500/5'
                        : '',
                    ]"
                  >
                    <AttendanceMarkButton
                      v-if="attends(lesson, student.student_id)"
                      :status="cellStatus(lesson.sessionId, student.student_id)"
                      :label="`${student.full_name} — ${lesson.subjectName}`"
                      :disabled="!lesson.editable || submitting"
                      @change="setMark(lesson.sessionId, student.student_id, $event)"
                    />
                    <!-- Not in this subgroup: there is no lesson of theirs to mark. -->
                    <span
                      v-else
                      class="block text-xs text-gray-300 dark:text-gray-600"
                      :title="t('attendance.notEnrolled')"
                      >—</span
                    >
                  </td>
                  <td
                    v-for="index in fillerColumns"
                    :key="`filler-${index}`"
                    aria-hidden="true"
                    class="hidden border-l border-gray-100 xl:table-cell dark:border-gray-800"
                  ></td>
                  <td class="border-l border-gray-100 px-3 py-2.5 text-center dark:border-gray-800">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {{ rowCount(student.student_id) }}/{{ rowTotal(student.student_id) }}
                    </span>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/60">
                  <td class="sticky left-0 z-10 border-r border-gray-100 bg-gray-50 px-2 py-3 sm:px-3 xl:px-5 text-xs font-medium uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400">
                    {{ t('attendance.presentPerLesson') }}
                  </td>
                  <td
                    v-for="lesson in dayLessons"
                    :key="lesson.sessionId"
                    class="border-l border-gray-100 px-2 py-3 text-center text-sm font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-300"
                  >
                    {{ columnCount(lesson) }}
                  </td>
                  <td
                    v-for="index in fillerColumns"
                    :key="`filler-${index}`"
                    aria-hidden="true"
                    class="hidden border-l border-gray-100 xl:table-cell dark:border-gray-800"
                  ></td>
                  <td class="border-l border-gray-100 px-3 py-3 text-center text-sm font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-300">
                    {{ dayPresentCount }}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </template>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { AlertCircle, Check, CircleAlert, Loader2, ShieldAlert } from 'lucide-vue-next'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import AttendanceMarkButton from '@/components/attendance/AttendanceMarkButton.vue'
import AttendanceToolbar from '@/components/attendance/AttendanceToolbar.vue'
import StatisticsButton from '@/components/analytics/StatisticsButton.vue'
import type { StatisticsOfferingOption } from '@/components/analytics/ClassStatisticsModal.vue'
import type { StatisticsClassGroupOption } from '@/components/analytics/AttendanceStatisticsModal.vue'
import { useAuth } from '@/composables/useAuth'
import { getTeacherMyClassesApi, getClassStudentsApi } from '@/api/teacherDashboard'
import { getAcademicYearsApi } from '@/api/academic'
import {
  formatTimeRange,
  getSubjectSchedulesApi,
  timeToMinutes,
  type SubjectSchedule,
  type SubjectScheduleFilters,
} from '@/api/schedule'
import {
  saveOfferingAttendanceApi,
  getSessionDayMarks,
  type AttendanceMark,
  type AttendanceStatus,
} from '@/api/attendance'
import { useToast } from '@/composables/useToast'
import type { UserRole } from '@/types/auth'
import type { ClassStudent, TeacherClassGroup } from '@/types/teacherDashboard'
import type { QuarterDates } from '@/types/academic'
import { useQuarterStore } from '@/stores/quarter'
import {
  currentPeriod,
  formatDayMonth,
  formatWeekRange,
  formatWeekday,
  parseIsoDate,
  startOfWeek,
  toCalendarLocale,
  toIsoDate,
  weeksOfMonth,
} from '@/utils/attendanceWeeks'

const { t, locale } = useI18n()
const { activeRoles: roles } = useAuth()
const toast = useToast()

const canView = computed(() =>
  (['teacher', 'homeroom_teacher'] as UserRole[]).some(role => roles.value?.includes(role)),
)

const calendarLocale = computed(() => toCalendarLocale(locale.value))

/** Page size for a class group's quarter schedules. */
const PAGE_SIZE = 200

const classesLoading = ref(true)
const pendingLoads = ref(0)
const sheetLoading = computed(() => pendingLoads.value > 0)
const submitting = ref(false)
const loadError = ref<string | null>(null)
/** Sheet-level failure — leaves the toolbar usable so another day can be picked. */
const sheetError = ref<string | null>(null)

const classrooms = ref<TeacherClassGroup[]>([])
const classroomId = ref<number | null>(null)
const students = ref<ClassStudent[]>([])
const schedules = ref<SubjectSchedule[]>([])
/** Subgroup class group id → the student ids enrolled in it. */
const subgroupStudents = ref<Record<number, Set<number>>>({})
/**
 * Fallback for a backend that doesn't send `can_edit` on schedules yet: the
 * sessions of the same list asked for with `only_mine`. `null` when it wasn't
 * needed or failed — the sheet then reads ownership off `sessions` alone.
 */
const ownedSessions = ref<Set<number> | null>(null)
/** Session id → whether its owner schedule may be marked. */
const manageableSessions = computed(() => {
  const flags = new Map<number, boolean>()
  for (const schedule of schedules.value) {
    for (const session of schedule.sessions ?? []) {
      flags.set(session.id, canEditSchedule(schedule, session.id))
    }
  }
  return flags
})

const period = ref(currentPeriod())
const weeks = computed(() => weeksOfMonth(period.value))
const weekId = ref(toIsoDate(startOfWeek(new Date())))
const selectedDay = ref('')

/** Term dates of the active academic year; empty if the backend doesn't send them. */
const quarters = ref<QuarterDates[]>([])
const academicYearId = ref<number | null>(null)

const selectedClassroom = computed(
  () => classrooms.value.find(item => item.class_group_id === classroomId.value) ?? null,
)
const selectedWeek = computed(
  () => weeks.value.find(week => week.id === weekId.value) ?? weeks.value[0],
)
const schoolDays = computed(() => selectedWeek.value?.days.slice(0, 5) ?? [])

/** Term dates are optional on the backend — only dated quarters can be matched. */
type DatedQuarter = QuarterDates & { start: string; end: string }

const datedQuarters = computed(() =>
  quarters.value.filter((item): item is DatedQuarter => Boolean(item.start && item.end)),
)

/**
 * The quarter the visible week belongs to. Quarters rarely start on a Monday,
 * so a week can straddle a boundary: match the selected day first, and fall
 * back to any quarter the week overlaps.
 */
const weekQuarter = computed(() => {
  const day = selectedDay.value
  const exact = day && datedQuarters.value.find(item => day >= item.start && day <= item.end)
  if (exact) return exact.quarter

  const week = selectedWeek.value
  if (!week) return null
  return (
    datedQuarters.value.find(item => week.start <= item.end && week.end >= item.start)?.quarter ??
    null
  )
})

/** Set by the select; cleared again as soon as the dates can answer for themselves. */
const quarterOverride = ref<number | null>(null)
/** A quarter picked on another page — the sheet opens inside it. */
const quarterStore = useQuarterStore()
/** `current_quarter` of the active year — the fallback when no term dates exist. */
const currentQuarter = ref<number | null>(null)

/**
 * Which schedules the sheet is built from. Prefers the week's own quarter so the
 * value always agrees with what's on screen, but stays selectable when the
 * backend sends quarters without dates.
 */
const selectedQuarter = computed(
  () =>
    quarterOverride.value ??
    weekQuarter.value ??
    currentQuarter.value ??
    quarters.value[0]?.quarter ??
    null,
)

/**
 * The offerings the register grid may be asked for — the caller's own lessons
 * in the class on screen. `other_sessions` are deliberately not here: those are
 * another teacher's lessons, shown read-only on the sheet, and the analytics
 * endpoint would 403 them.
 *
 * Deduplicated, because `schedules` holds one row per quarter and a subject
 * taught all year appears in each.
 */
const statisticsOfferings = computed<StatisticsOfferingOption[]>(() => {
  const seen = new Map<number, StatisticsOfferingOption>()
  for (const schedule of schedules.value) {
    // A free entry — a break, a club — has no offering to run analytics over.
    if (schedule.offering_id === null || !schedule.offering) continue
    // The list holds the whole class group's timetable now; another teacher's
    // subject is readable on the sheet but would 403 in the analytics endpoint.
    if (
      !(schedule.sessions ?? []).some(session => manageableSessions.value.get(session.id) === true)
    ) {
      continue
    }
    if (seen.has(schedule.offering_id)) continue
    seen.set(schedule.offering_id, {
      offeringId: schedule.offering_id,
      label: schedule.title || schedule.offering.subject_name,
      sublabel: schedule.class_group?.name ?? schedule.offering.class_group_name,
    })
  }
  return [...seen.values()]
})

/** Every class the caller teaches — the overview aggregates all their subjects. */
const statisticsClassGroups = computed<StatisticsClassGroupOption[]>(() =>
  classrooms.value.map(classroom => ({
    classGroupId: classroom.class_group_id,
    label: classroom.display_name,
  })),
)

/**
 * A column of the sheet — one lesson actually on the timetable that day. It is
 * either the caller's own (markable) or another teacher's (shown, read-only).
 */
interface DayLesson {
  offeringId: number | null
  sessionId: number
  /** `"09:00:00"`. Lessons are placed by time, so the range names the column. */
  timeStart: string
  timeEnd: string
  subjectName: string
  editable: boolean
  /** The subgroup this lesson is taught to, named on the column; `null` for the class's own. */
  groupName: string | null
  /**
   * Who attends it: `null` when the whole class does — the ordinary case.
   */
  studentIds: Set<number> | null
}

/** Backend weekday of an ISO date: 0 = Monday … 6 = Sunday. */
function apiWeekdayOf(iso: string): number {
  return (parseIsoDate(iso).getDay() + 6) % 7
}

/**
 * Whether the caller may mark a session, as opposed to only read it back. The
 * whole class group's timetable is on the sheet, so this is what separates the
 * caller's own lessons from the columns that are there to be seen.
 *
 * `ownBucket` means the session arrived under its owner schedule. Foreign
 * copies use the owner schedule's flag indexed by session id.
 */
function isManageable(schedule: SubjectSchedule, sessionId: number, ownBucket: boolean): boolean {
  if (ownBucket) return canEditSchedule(schedule, sessionId)
  return manageableSessions.value.get(sessionId) === true
}

/** Free schedule entries have no offering attendance register. */
function canEditSchedule(schedule: SubjectSchedule, sessionId: number): boolean {
  if (schedule.offering_id === null) return false
  if (typeof schedule.can_edit === 'boolean') return schedule.can_edit
  return ownedSessions.value?.has(sessionId) ?? true
}

/**
 * Whose lesson a schedule's column is: the class's own, or one of its subgroups'
 * — in which case only that subgroup's students belong in the column.
 */
function audienceOf(schedule: SubjectSchedule): Pick<DayLesson, 'groupName' | 'studentIds'> {
  const group = schedule.class_group_id
  if (group == null || group === classroomId.value) return { groupName: null, studentIds: null }
  return {
    groupName: schedule.class_group?.name ?? null,
    studentIds: subgroupStudents.value[group] ?? new Set<number>(),
  }
}

/** Whether a student sits in the lesson at all — everyone does, unless it is a subgroup's. */
function attends(lesson: DayLesson, studentId: number): boolean {
  return lesson.studentIds === null || lesson.studentIds.has(studentId)
}

/** The students a lesson's column is actually about. */
function lessonStudents(lesson: DayLesson): ClassStudent[] {
  if (lesson.studentIds === null) return students.value
  return students.value.filter(student => attends(lesson, student.student_id))
}

/** The lessons of the day one student is marked for. */
function lessonsOf(studentId: number): DayLesson[] {
  return scheduledLessons.value.filter(lesson => attends(lesson, studentId))
}

/** The same, narrowed to the ones the caller may mark — what the row checkbox drives. */
function editableLessonsOf(studentId: number): DayLesson[] {
  return editableLessons.value.filter(lesson => attends(lesson, studentId))
}

/**
 * The day's lessons in time order. `sessions` are the caller's own and
 * `other_sessions` the rest of the class group's timetable, so a lesson taken
 * by another teacher still shows its subject and marks — just not editable.
 * Free schedule entries are visible but cannot receive offering attendance.
 */
const dayLessons = computed<DayLesson[]>(() => {
  if (!selectedDay.value) return []
  const weekday = apiWeekdayOf(selectedDay.value)

  const byId = new Map<number, DayLesson>()
  for (const schedule of schedules.value) {
    for (const session of schedule.other_sessions ?? []) {
      if (session.weekday !== weekday) continue
      byId.set(session.id, {
        sessionId: session.id,
        timeStart: session.time_start,
        timeEnd: session.time_end,
        offeringId: session.offering_id,
        subjectName: session.subject_name,
        editable: session.offering_id !== null && isManageable(schedule, session.id, false),
        ...audienceOf(schedule),
      })
    }
  }
  // Own lessons go in last: a session reachable both ways is the editable one,
  // and every schedule repeats the others under `other_sessions`.
  for (const schedule of schedules.value) {
    for (const session of schedule.sessions ?? []) {
      if (session.weekday !== weekday) continue
      byId.set(session.id, {
        sessionId: session.id,
        timeStart: session.time_start,
        timeEnd: session.time_end,
        offeringId: schedule.offering_id,
        subjectName: schedule.title || schedule.description || '',
        editable: isManageable(schedule, session.id, true),
        ...audienceOf(schedule),
      })
    }
  }

  return [...byId.values()].sort(
    (a, b) =>
      timeToMinutes(a.timeStart) - timeToMinutes(b.timeStart) ||
      timeToMinutes(a.timeEnd) - timeToMinutes(b.timeEnd),
  )
})

/** Every lesson of the day — what attendance is loaded and counted for. */
const scheduledLessons = computed(() => dayLessons.value)

/**
 * A day holding one or two lessons would stretch those columns across the whole
 * sheet and read as a pair of banners rather than a register, so the grid is
 * padded out to this many columns and the surplus is left blank.
 */
const MIN_COLUMNS = 10

const fillerColumns = computed(() => Math.max(0, MIN_COLUMNS - dayLessons.value.length))
const displayColumnCount = computed(() => dayLessons.value.length + fillerColumns.value)

/**
 * Padded columns are sized by percentage rather than by a pixel width: a blank
 * column has no content to claim space with, and a pixel minimum would widen
 * the sheet past the scroll container for no gain. Only set while padding, so a
 * full day keeps its natural content-driven widths. The three extra shares
 * stand in for the sticky student column and the total column.
 */
const columnWidth = computed(() =>
  fillerColumns.value ? `${(100 / (MIN_COLUMNS + 3)).toFixed(3)}%` : undefined,
)

/** Lessons the caller may actually mark and submit. */
const editableLessons = computed(() =>
  scheduledLessons.value.filter(lesson => lesson.editable),
)

// Keys identify one student's mark for a session on a particular date.
const saved = ref<Record<string, AttendanceStatus>>({})
const drafts = ref<Record<string, AttendanceStatus | null>>({})
const hasUnsavedChanges = computed(() =>
  Object.keys(drafts.value).some(key => key.startsWith(selectedDay.value + '|')),
)

function cellKey(sessionId: number, studentId: number, date = selectedDay.value): string {
  return `${date}|${sessionId}|${studentId}`
}

function cellStatus(sessionId: number, studentId: number): AttendanceStatus | null {
  const key = cellKey(sessionId, studentId)
  return key in drafts.value ? drafts.value[key] : saved.value[key] ?? null
}

function isPresent(sessionId: number, studentId: number): boolean {
  return cellStatus(sessionId, studentId) === 'present'
}

async function loadClasses(quarter = selectedQuarter.value): Promise<void> {
  classesLoading.value = true
  loadError.value = null
  try {
    const previous = classroomId.value
    const { data } = await getTeacherMyClassesApi(quarter ? { quarter } : undefined)
    classrooms.value = Array.isArray(data) ? data : []
    if (previous !== null && classrooms.value.some(item => item.class_group_id === previous)) {
      classroomId.value = previous
    } else if (classrooms.value.length) {
      const homeroom = classrooms.value.find(item => item.is_homeroom)
      classroomId.value = (homeroom ?? classrooms.value[0]).class_group_id
    } else classroomId.value = null
  } catch {
    loadError.value = t('attendance.loadFailed')
  } finally {
    classesLoading.value = false
  }
}

/** Optional extra: without it the quarter select simply doesn't render. */
async function loadQuarters(): Promise<void> {
  try {
    const { data } = await getAcademicYearsApi()
    const active = data.find(year => year.is_active)
    academicYearId.value = active?.id ?? null
    currentQuarter.value = active?.current_quarter ?? null
    quarters.value = active?.quarters ?? []
  } catch {
    quarters.value = []
  }
}

async function loadStudents(): Promise<void> {
  const classGroup = classroomId.value
  if (!classGroup) return

  const sheet = saved.value
  pendingLoads.value++
  loadError.value = null
  try {
    const { data } = await getClassStudentsApi(classGroup)
    if (sheet === saved.value) students.value = data.students ?? []
  } catch {
    if (sheet !== saved.value) return
    students.value = []
    loadError.value = t('attendance.loadFailed')
  } finally {
    pendingLoads.value--
  }
}

/** Every subject the class group is taught that quarter, with its weekly sessions. */
async function loadSchedules(): Promise<void> {
  const classGroup = classroomId.value
  if (!classGroup || selectedQuarter.value === null) {
    schedules.value = []
    console.log('No class group or quarter selected, skipping schedule load.')
    return
  }
  const sheet = saved.value
  pendingLoads.value++
  sheetError.value = null
  const filters = {
    class_group: classGroup,
    // A subgroup's lesson is one of this class's hours too — the subject is
    // just taught to part of it, which is what the roster below narrows. A
    // subgroup itself has none to add, so its sheet is only its own lessons.
    include_minor_groups: selectedClassroom.value?.class_group_type !== 'minor',
    quarter: selectedQuarter.value,
    academic_year: academicYearId.value ?? undefined,
    page_size: PAGE_SIZE,
  }
  try {
    const { data } = await getSubjectSchedulesApi(filters)
    const [owned, rosters] = await Promise.all([
      loadOwnedSessions(data, filters),
      loadSubgroupStudents(data, classGroup),
    ])
    if (sheet !== saved.value) return
    ownedSessions.value = owned
    subgroupStudents.value = rosters
    schedules.value = data
  } catch {
    if (sheet !== saved.value) return
    schedules.value = []
    ownedSessions.value = null
    subgroupStudents.value = {}
    sheetError.value = t('attendance.loadFailed')
  } finally {
    pendingLoads.value--
  }
}

/**
 * The caller's own sessions, asked for only while the backend leaves `can_edit`
 * off a schedule — once every row carries it, this costs no request. Allowed to
 * fail on its own: `null` falls back to the `sessions` / `other_sessions` split.
 */
async function loadOwnedSessions(
  list: SubjectSchedule[],
  filters: SubjectScheduleFilters,
): Promise<Set<number> | null> {
  if (list.every(schedule => typeof schedule.can_edit === 'boolean')) return null
  try {
    const { data } = await getSubjectSchedulesApi({ ...filters, only_mine: true })
    return new Set(data.flatMap(schedule => (schedule.sessions ?? []).map(session => session.id)))
  } catch {
    return null
  }
}

/**
 * Who actually sits in each subgroup whose lessons made it onto the sheet. Only
 * part of the class attends one, so its column is theirs alone — the rest of the
 * register would otherwise invite marks for students who were never there.
 *
 * A subgroup whose roster is unavailable has no editable cells.
 */
async function loadSubgroupStudents(schedules: SubjectSchedule[], own: number) {
  const ids = [
    ...new Set(
      schedules
        .map(schedule => schedule.class_group_id)
        .filter((id): id is number => id != null && id !== own),
    ),
  ]
  const rosters: Record<number, Set<number>> = {}
  await Promise.all(
    ids.map(async id => {
      try {
        const { data } = await getClassStudentsApi(id)
        rosters[id] = new Set((data.students ?? []).map(student => student.student_id))
      } catch {
        // Left unknown on purpose — see above.
      }
    }),
  )
  return rosters
}

/**
 * Attendance is fetched per lesson, so one day is one request per column.
 * Days with unsubmitted edits are left alone rather than overwritten.
 */
let dayLoad = 0
async function loadDay(): Promise<void> {
  const request = ++dayLoad
  const sheet = saved.value
  const date = selectedDay.value
  // Other teachers' lessons are fetched too — they're displayed, just not editable.
  const lessons = scheduledLessons.value
  if (!date || !lessons.length) return
  if (hasUnsavedChanges.value) {
    sheetError.value = null
    return
  }

  pendingLoads.value++
  sheetError.value = null
  try {
    const responses = await Promise.all(lessons.map(lesson => getSessionDayMarks(lesson.sessionId, date)))
    if (request !== dayLoad || sheet !== saved.value) return
    for (const key of Object.keys(sheet)) {
      if (key.startsWith(date + '|')) delete sheet[key]
    }
    for (const records of responses) {
      for (const record of records) sheet[cellKey(record.session, record.student, date)] = record.status
    }
  } catch {
    if (request === dayLoad && sheet === saved.value) sheetError.value = t('attendance.loadFailed')
  } finally {
    pendingLoads.value--
  }
}

/** The day is normally refetched by the `dayKey` watcher; a retry has to ask. */
async function reloadSheet(): Promise<void> {
  await loadSchedules()
  await loadDay()
}

onMounted(async () => {
  if (!canView.value) {
    classesLoading.value = false
    return
  }
  await loadQuarters()
  // Today's week answers for itself unless another page picked a different quarter.
  const shared = quarterStore.quarter
  if (
    quarterStore.picked &&
    shared !== selectedQuarter.value &&
    quarters.value.some(item => item.quarter === shared)
  ) {
    jumpToQuarter(shared)
  }
  await loadClasses()
  await Promise.all([loadStudents(), loadSchedules()])
})

watch(classroomId, (next, previous) => {
  if (classesLoading.value || next === previous) return
  // Marks belong to the class that was on screen — keeping them would both show
  // the wrong sheet and make `loadDay` skip the new class's dates as "unsaved".
  drafts.value = {}
  saved.value = {}
  loadStudents()
  loadSchedules()
})

watch(selectedQuarter, async (next, previous) => {
  if (classesLoading.value || next === previous) return
  schedules.value = []
  students.value = []
  drafts.value = {}
  saved.value = {}
  await loadClasses(next)
  await Promise.all([loadStudents(), loadSchedules()])
})

// Once the visible week identifies a quarter by itself, the explicit pick is
// redundant — dropping it keeps the select in step with the week navigation.
watch(weekId, () => {
  if (weekQuarter.value !== null) quarterOverride.value = null
})

// Keep the week selection inside the picked month, and the day inside the week.
watch(weeks, list => {
  if (!list.some(week => week.id === weekId.value)) weekId.value = list[0].id
})
watch(
  schoolDays,
  days => {
    if (!days.includes(selectedDay.value)) selectedDay.value = days[0] ?? ''
  },
  { immediate: true },
)

// One watcher for both, so switching day and loading schedules can't double-fetch.
const dayKey = computed(
  () => `${selectedDay.value}|${scheduledLessons.value.map(lesson => lesson.sessionId).join(',')}`,
)
watch(dayKey, () => {
  loadDay()
})

function setMark(sessionId: number, studentId: number, status: AttendanceStatus | null): void {
  const key = cellKey(sessionId, studentId)
  if (status === (saved.value[key] ?? null)) delete drafts.value[key]
  else drafts.value[key] = status
}

function toggleColumn(lesson: DayLesson, present: boolean): void {
  for (const student of lessonStudents(lesson)) {
    setMark(lesson.sessionId, student.student_id, present ? 'present' : null)
  }
}

function toggleRow(studentId: number, present: boolean): void {
  for (const lesson of editableLessonsOf(studentId)) {
    setMark(lesson.sessionId, studentId, present ? 'present' : null)
  }
}

function setAllForDay(present: boolean): void {
  for (const lesson of editableLessons.value) toggleColumn(lesson, present)
}

const canMark = computed(
  () =>
    !submitting.value &&
    !sheetLoading.value &&
    !sheetError.value &&
    classroomId.value !== null &&
    students.value.length > 0 &&
    editableLessons.value.length > 0,
)
const canSubmit = computed(() => canMark.value && hasUnsavedChanges.value)

async function submitDay(): Promise<void> {
  if (!canSubmit.value) return
  const date = selectedDay.value
  const sheet = saved.value
  const edits = drafts.value
  const batches = new Map<number, { label: string; marks: AttendanceMark[] }>()
  for (const lesson of editableLessons.value) {
    if (lesson.offeringId === null) continue
    for (const { student_id } of lessonStudents(lesson)) {
      const key = cellKey(lesson.sessionId, student_id, date)
      if (!(key in edits)) continue
      let batch = batches.get(lesson.offeringId)
      if (!batch) {
        const label = [lesson.subjectName, lesson.groupName].filter(Boolean).join(' · ')
        batch = { label, marks: [] }
        batches.set(lesson.offeringId, batch)
      }
      batch.marks.push({ session: lesson.sessionId, student: student_id, status: edits[key] })
    }
  }

  submitting.value = true
  try {
    const failed = await Promise.all(Array.from(batches, async ([offeringId, batch]) => {
      try {
        const { data } = await saveOfferingAttendanceApi(offeringId, date, batch.marks)
        for (const mark of data) {
          const key = cellKey(mark.session, mark.student, date)
          if (mark.status === null) delete sheet[key]
          else sheet[key] = mark.status
          delete edits[key]
        }
        return null
      } catch {
        return batch.label
      }
    }))
    const labels = failed.filter(label => label !== null)
    if (labels.length) {
      toast.error(t('attendance.submitFailed'), t('attendance.unsavedOfferings', { offerings: labels.join(', ') }))
    } else {
      toast.success(t('attendance.submitted'), formatDayMonth(date))
    }
  } finally {
    submitting.value = false
  }
}

function isColumnFull(lesson: DayLesson): boolean {
  const attendees = lessonStudents(lesson)
  return (
    attendees.length > 0 &&
    attendees.every(student => isPresent(lesson.sessionId, student.student_id))
  )
}

function columnCount(lesson: DayLesson): number {
  return lessonStudents(lesson).filter(student => isPresent(lesson.sessionId, student.student_id))
    .length
}

/** Counts every lesson on screen, including other teachers' — it's what's shown. */
function rowCount(studentId: number): number {
  return lessonsOf(studentId).filter(lesson => isPresent(lesson.sessionId, studentId)).length
}

/** The denominator beside it: a subgroup's lessons only count for its own students. */
function rowTotal(studentId: number): number {
  return lessonsOf(studentId).length
}

/** Drives the row checkbox, so it tracks only the lessons that toggle. */
function isRowFull(studentId: number): boolean {
  const lessons = editableLessonsOf(studentId)
  return lessons.length > 0 && lessons.every(lesson => isPresent(lesson.sessionId, studentId))
}

const dayPresentCount = computed(() =>
  students.value.reduce((total, student) => total + rowCount(student.student_id), 0),
)

const dayRate = computed(() => {
  // Not students × lessons any more: a subgroup's column only has cells for the
  // students who sit in it.
  const cells = scheduledLessons.value.reduce(
    (total, lesson) => total + lessonStudents(lesson).length,
    0,
  )
  return cells === 0 ? 0 : Math.round((dayPresentCount.value / cells) * 100)
})

function onPeriodChange(value: string): void {
  period.value = value || currentPeriod()
}

/** The select's pick also becomes the quarter the other pages open on. */
function onQuarterChange(value: number): void {
  quarterStore.setQuarter(value)
  jumpToQuarter(value)
}

/**
 * Lands on today when it falls inside the quarter, otherwise on its first week.
 * Quarters can come back without dates, in which case the pick only re-filters
 * the schedules and the week selection is left where it is.
 */
function jumpToQuarter(value: number): void {
  quarterOverride.value = value
  const target = quarters.value.find(item => item.quarter === value)
  if (!target?.start || !target.end) return

  const today = new Date()
  const iso = toIsoDate(today)
  const landing = iso >= target.start && iso <= target.end ? today : parseIsoDate(target.start)
  period.value = currentPeriod(landing)
  weekId.value = toIsoDate(startOfWeek(landing))
}

function shiftWeek(direction: number): void {
  const current = selectedWeek.value
  if (!current) return
  const monday = parseIsoDate(current.start)
  monday.setDate(monday.getDate() + direction * 7)
  period.value = `${monday.getFullYear()}-${`${monday.getMonth() + 1}`.padStart(2, '0')}`
  weekId.value = toIsoDate(monday)
}

function goToToday(): void {
  const today = new Date()
  period.value = currentPeriod(today)
  weekId.value = toIsoDate(startOfWeek(today))
  const iso = toIsoDate(today)
  if (schoolDays.value.includes(iso)) selectedDay.value = iso
}

function weekdayName(iso: string): string {
  return formatWeekday(iso, calendarLocale.value)
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
}
</script>
