<template>
  <AdminLayout>
    <div class="space-y-6">

      <Breadcrumb backTo="/subjects/active" :crumbs="[{ label: $t('subjects.title'), to: '/subjects/active' }, { label: subject?.name || '' }]" />

      <!-- Loading skeleton -->
      <template v-if="loadingDetail">
        <div class="animate-pulse space-y-4">
          <div class="h-8 w-64 rounded-lg bg-gray-200 dark:bg-gray-700" />
          <div class="h-4 w-40 rounded bg-gray-200 dark:bg-gray-700" />
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div v-for="n in 4" :key="n" class="h-24 rounded-xl bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </template>

      <!-- Error state -->
      <div
        v-else-if="detailError"
        class="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/20 dark:bg-error-500/10"
      >
        <AlertCircle class="mx-auto mb-2 h-8 w-8 text-error-500" />
        <p class="text-sm font-medium text-error-700 dark:text-error-400">{{ detailError }}</p>
        <button
          @click="fetchDetail"
          class="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white hover:bg-error-600 transition"
        >
          <RefreshCw class="h-3.5 w-3.5" />
          {{ $t('common.loading') }}
        </button>
      </div>

      <template v-else-if="subject">
        <!-- ── Header ─────────────────────────────────────────── -->
        <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-2xl font-semibold text-gray-800 dark:text-white/90">
                {{ subject.name }}
              </h1>
              <!-- Language badge -->
              <span :class="langBadgeClass(subject.language_group)">
                {{ formatLanguageGroup(subject.language_group, t) }}
              </span>
              <!-- Status badge -->
              <span :class="statusBadgeClass(subject.status)">
                {{ statusLabel(subject.status) }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              <!-- Teacher -->
              <div class="flex items-center gap-1.5">
                <GraduationCap class="h-4 w-4" />
                <span>
                  {{ subject.primary_teacher
                    ? subject.primary_teacher.user.first_name + ' ' + subject.primary_teacher.user.last_name
                    : $t('subjects.noTeacher') }}
                </span>
              </div>
              <!-- Added by -->
              <div class="flex items-center gap-1.5">
                <UserIcon class="h-4 w-4" />
                <span>
                  {{ $t('subjects.addedBy') }}:
                  {{ formatUserName(subject.added_by) }}
                </span>
              </div>
            </div>

            <!-- Classes offered -->
            <div v-if="subject.offerings.length" class="flex flex-wrap gap-1.5 pt-0.5">
              <button
                v-for="o in subject.offerings"
                :key="o.id"
                @click="selectClassGroup(o.class_group.id)"
                :class="[
                'transition inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:bg-white/10 dark:text-white/70',
                activeClassGroup === o.class_group.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-white/5',]"
              >
                {{ o.class_group.display_name }}
            </button>
            </div>
          </div>

          <!-- Page actions, behind one menu — the same shape as AssignmentsList's header. -->
          <div v-if="hasActions" ref="actionsRoot" class="relative shrink-0 self-start">
            <button
              type="button"
              class="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-white/5"
              :aria-label="$t('common.actions')"
              aria-haspopup="menu"
              :aria-expanded="actionsOpen"
              @click="actionsOpen = !actionsOpen"
            >
              <MoreVertical class="h-5 w-5" />
            </button>
            <div
              v-if="actionsOpen"
              class="absolute right-0 z-30 mt-2 w-56 rounded-lg border border-gray-200 bg-white py-1 shadow-theme-md dark:border-gray-700 dark:bg-gray-900"
              role="menu"
            >
              <!-- Add Lesson (admin + teacher only) -->
              <button
                v-if="canAddLesson"
                type="button"
                role="menuitem"
                class="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-gray-50 dark:text-brand-400 dark:hover:bg-white/5"
                @click="runAction(openAddLessonModal)"
              >
                <Plus class="h-4 w-4" /> {{ $t('subjects.addLesson') }}
              </button>
              <!-- Create Homework — teachers only, the homework routes are not open to admins -->
              <button
                v-if="canAddHomework"
                type="button"
                role="menuitem"
                class="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                @click="runAction(goToCreateHomework)"
              >
                <NotebookPen class="h-4 w-4" /> {{ $t('homeworks.create') }}
              </button>
              <div
                v-if="(canAddLesson || canAddHomework) && statisticsOfferings.length"
                class="my-1 border-t border-gray-100 dark:border-gray-800"
              ></div>
              <!-- This subject's classes against the topics they were marked on —
                   the gradebook below, charted. It follows the class-group chips
                   above, so the grid opens on whichever class is being read. -->
              <button
                v-if="statisticsOfferings.length"
                type="button"
                role="menuitem"
                class="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                @click="runAction(() => (statisticsOpen = true))"
              >
                <ChartColumnBig class="h-4 w-4" /> {{ $t('statistics.button') }}
              </button>
            </div>
          </div>
        </div>

        <!-- ── Stats row ──────────────────────────────────────── -->
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div
            v-for="stat in statsCards"
            :key="stat.label"
            class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <div class="flex items-center gap-3">
              <div :class="['flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', stat.iconBg]">
                <component :is="stat.icon" :class="['h-5 w-5', stat.iconColor]" />
              </div>
              <div>
                <p class="text-xs text-gray-500 dark:text-gray-400">{{ stat.label }}</p>
                <p class="text-xl font-semibold text-gray-800 dark:text-white/90">
                  {{ stat.value }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- ── Quarter selector ───────────────────────────────── -->
        <div class="flex items-center gap-2">
          <button
            v-for="q in [1, 2, 3, 4]"
            :key="q"
            @click="selectQuarter(q)"
            :class="[
              'flex h-9 w-16 items-center justify-center rounded-lg text-sm font-medium transition',
              activeQuarter === q
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-white/5',
            ]"
          >
            Q{{ q }}
          </button>
          <span v-if="loadingGrades" class="ml-3 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
            <Loader2 class="h-3.5 w-3.5 animate-spin" />
            {{ $t('common.loading') }}
          </span>
        </div>

        <!-- Quarter stats strip -->
        <div
          v-if="grades"
          class="flex flex-wrap gap-x-6 gap-y-1 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm dark:border-gray-800 dark:bg-gray-800/50"
        >
          <span class="text-gray-500 dark:text-gray-400">
            {{ $t('subjects.studentsCount') }}:
            <strong class="text-gray-800 dark:text-white/90">{{ grades.students_count }}</strong>
          </span>
          <span class="text-gray-500 dark:text-gray-400">
            {{ $t('lessons.title') }}:
            <strong class="text-gray-800 dark:text-white/90">{{ grades.lessons_count }}</strong>
          </span>
          <span class="text-gray-500 dark:text-gray-400">
            {{ $t('subjects.avgPoints') }}:
            <strong class="text-gray-800 dark:text-white/90">{{ grades.average_subject_points.toFixed(1) }}</strong>
          </span>
          <span class="text-gray-500 dark:text-gray-400">
            {{ $t('subjects.completion') }}:
            <strong class="text-gray-800 dark:text-white/90">{{ grades.completion_percent.toFixed(0) }}%</strong>
          </span>
        </div>

        <!-- ── Main content: gradebook + sidebar ─────────────── -->
        <div class="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_280px]">

          <!-- Left column -->
          <div class="space-y-6 min-w-0">

            <!-- Lessons table -->
            <div
              v-if="grades && grades.lessons.length"
              class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <div class="border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                <h2 class="text-sm font-semibold text-gray-800 dark:text-white/90">
                  {{ $t('lessons.title') }} — Q{{ activeQuarter }}
                </h2>
              </div>
              <div class="max-w-full overflow-x-auto custom-scrollbar">
                <table class="w-full min-w-[640px]">
                  <thead>
                    <tr class="border-b border-gray-100 dark:border-gray-800">
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 w-10">#</th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{{ $t('common.name') }}</th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{{ $t('lessons.dayOfWeek') }}</th>
                      <th class="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{{ $t('subjects.classes') }}</th>
                      <th v-if="canAddLesson" class="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 w-16"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="lesson in grades.lessons"
                      :key="lesson.id"
                      class="border-b border-gray-100 last:border-0 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td class="px-5 py-3 text-sm text-gray-500 dark:text-gray-400">{{ lesson.order }}</td>
                      <td class="px-5 py-3 text-sm font-medium">
                        <router-link
                          :to="`/lessons/${lesson.id}`"
                          class="text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
                        >
                          {{ lesson.title }}
                        </router-link>
                      </td>
                      <td class="px-5 py-3 text-sm text-gray-600 dark:text-gray-300">{{ formatDate(lesson.date) }}</td>
                      <td class="px-5 py-3 text-sm text-gray-600 dark:text-gray-300">{{ lesson.class_group_name }}</td>
                      <td v-if="canAddLesson" class="px-5 py-3 text-right">
                        <button
                          v-if="lesson.can_edit === true"
                          type="button"
                          @click="openCopyLessonModal(lesson.id)"
                          :disabled="loadingCopySource === lesson.id"
                          :title="$t('lessons.copyLesson')"
                          :aria-label="$t('lessons.copyLesson')"
                          class="inline-flex items-center justify-center rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-brand-600 disabled:opacity-50 dark:hover:bg-white/5 dark:hover:text-brand-400 transition"
                        >
                          <Loader2 v-if="loadingCopySource === lesson.id" class="h-4 w-4 animate-spin" />
                          <Copy v-else class="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Gradebook -->
            <div
              v-if="grades && grades.top_grades.length && grades.lessons.length"
              class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <div class="border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                <h2 class="text-sm font-semibold text-gray-800 dark:text-white/90">
                  {{ $t('subjects.gradebook') }} — Q{{ activeQuarter }}
                </h2>
              </div>
              <div class="max-w-full overflow-x-auto custom-scrollbar">
                <table class="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr class="border-b border-gray-100 dark:border-gray-800">
                      <th class="sticky left-0 z-10 bg-white px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400 min-w-[160px]">
                        {{ $t('students.fullName') }}
                      </th>
                      <th
                        v-for="lesson in grades.lessons"
                        :key="lesson.id"
                        class="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 min-w-[48px]"
                        :title="lesson.title"
                      >
                        L{{ lesson.order }}
                      </th>
                      <th class="px-4 py-3 text-center text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 min-w-[64px]">
                        {{ $t('subjects.avg') }}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="student in pagedGradebookStudents"
                      :key="student.student_id"
                      class="border-b border-gray-100 last:border-0 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td class="sticky left-0 z-10 bg-white px-5 py-3 font-medium text-gray-800 dark:bg-gray-900 dark:text-white/90">
                        {{ student.student_name }}
                      </td>
                      <td
                        v-for="lesson in grades.lessons"
                        :key="lesson.id"
                        class="px-3 py-3 text-center"
                      >
                        <span
                          v-if="getCellGrade(lesson.id, student.student_id) !== null"
                          :class="['inline-flex h-7 w-8 items-center justify-center rounded text-xs font-semibold', gradeCellClass(getCellGrade(lesson.id, student.student_id)!)]"
                        >
                          {{ getCellGrade(lesson.id, student.student_id) }}
                        </span>
                        <span v-else class="text-gray-300 dark:text-gray-600">—</span>
                      </td>
                      <td class="px-4 py-3 text-center">
                        <span :class="['inline-flex h-7 min-w-[2rem] items-center justify-center rounded px-1.5 text-xs font-bold', gradeCellClass(student.grade)]">
                          {{ student.grade.toFixed(0) }}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div
                v-if="grades.top_grades.length > gradebookPageSizes[0]"
                class="border-t border-gray-200 px-5 py-3 dark:border-gray-800"
              >
                <Pagination
                  :total="grades.top_grades.length"
                  v-model:current-page="gradebookPage"
                  :page-size="gradebookPageSize"
                  :page-sizes="gradebookPageSizes"
                  @update:page-size="setGradebookPageSize"
                />
              </div>
            </div>

            <!-- Empty grades state -->
            <div
              v-else-if="grades && !loadingGrades"
              class="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-14 dark:border-gray-700 dark:bg-gray-900"
            >
              <BookOpen class="mb-3 h-10 w-10 text-gray-300 dark:text-gray-600" />
              <p class="text-sm text-gray-400 dark:text-gray-500">{{ $t('common.noData') }}</p>
            </div>
          </div>

          <!-- Right sidebar: Top students -->
          <div class="space-y-4">
            <div
              v-if="grades && grades.top_grades.length"
              class="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <div class="border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                <h2 class="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                  <Trophy class="h-4 w-4 text-warning-500" />
                  {{ $t('subjects.topStudents') }}
                </h2>
              </div>
              <ul class="divide-y divide-gray-100 dark:divide-gray-800">
                <li
                  v-for="(student, idx) in pagedTopStudents"
                  :key="student.student_id"
                  class="flex items-center gap-3 px-5 py-3"
                >
                  <!-- Rank — across the whole list, not within the page -->
                  <span :class="['flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', rankBadgeClass(topStudentsOffset + idx)]">
                    {{ topStudentsOffset + idx + 1 }}
                  </span>
                  <!-- Name -->
                  <span class="flex-1 truncate text-sm text-gray-800 dark:text-white/90">
                    {{ student.student_name }}
                  </span>
                  <!-- Grade -->
                  <span :class="['inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded px-1.5 text-xs font-bold', gradeCellClass(student.grade)]">
                    {{ student.grade.toFixed(0) }}
                  </span>
                </li>
              </ul>
              <!-- Compact pager: the full Pagination control doesn't fit a 280px column -->
              <div
                v-if="topStudentsPageCount > 1"
                class="flex items-center justify-between border-t border-gray-200 px-5 py-2.5 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400"
              >
                <span>
                  {{ topStudentsOffset + 1 }}–{{ topStudentsOffset + pagedTopStudents.length }}
                  / {{ sortedTopGrades.length }}
                </span>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    @click="topStudentsPage--"
                    :disabled="topStudentsPage <= 1"
                    :aria-label="$t('pagination.previous')"
                    class="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-300 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-white/5"
                  >
                    <ChevronLeft class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    @click="topStudentsPage++"
                    :disabled="topStudentsPage >= topStudentsPageCount"
                    :aria-label="$t('pagination.next')"
                    class="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-300 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-white/5"
                  >
                    <ChevronRight class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Subject info card -->
            <div class="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 space-y-3">
              <h3 class="text-sm font-semibold text-gray-800 dark:text-white/90">{{ $t('common.details') }}</h3>
              <dl class="space-y-2 text-sm">
                <div class="flex justify-between gap-2">
                  <dt class="text-gray-500 dark:text-gray-400">{{ $t('subjects.language') }}</dt>
                  <dd class="font-medium text-gray-800 dark:text-white/90">{{ formatLanguageGroup(subject.language_group, t) }}</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-gray-500 dark:text-gray-400">{{ $t('common.status') }}</dt>
                  <dd><span :class="statusBadgeClass(subject.status)">{{ statusLabel(subject.status) }}</span></dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-gray-500 dark:text-gray-400">{{ $t('subjects.addedBy') }}</dt>
                  <dd class="font-medium text-gray-800 dark:text-white/90 text-right">
                    {{ formatUserName(subject.added_by) }}
                  </dd>
                </div>
                <div v-if="subject.primary_teacher" class="flex justify-between gap-2">
                  <dt class="text-gray-500 dark:text-gray-400">{{ $t('lessons.teacher') }}</dt>
                  <dd class="font-medium text-gray-800 dark:text-white/90 text-right">
                    {{ subject.primary_teacher.user.first_name }} {{ subject.primary_teacher.user.last_name }}
                  </dd>
                </div>
                <div v-if="subject.primary_teacher?.occupation" class="flex justify-between gap-2">
                  <dt class="text-gray-500 dark:text-gray-400">{{ $t('teachers.position') }}</dt>
                  <dd class="font-medium text-gray-800 dark:text-white/90 text-right">{{ subject.primary_teacher.occupation }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </template>
    </div>


    <!-- Opened from the actions menu; lives out here because the menu closes. -->
    <ClassStatisticsModal
      :open="statisticsOpen"
      :offerings="statisticsOfferings"
      :default-offering-id="activeOfferingId"
      @close="statisticsOpen = false"
    />

    <!-- Add Lesson Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="showAddLessonModal"
          class="fixed inset-0 z-[100000] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 sm:items-center"
          @mousedown="addLessonBackdrop.onMouseDown"
          @mouseup="addLessonBackdrop.onMouseUp"
        >
          <div class="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold text-gray-800 dark:text-white/90">{{ copyingFromLessonId ? $t('lessons.copyTitle') : $t('lessons.createTitle') }}</h3>
              <button @click="showAddLessonModal = false" class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5">
                <X class="h-4 w-4" />
              </button>
            </div>
            <form @submit.prevent="handleSubmitLesson" class="mt-4 space-y-4">
              <!-- Offering (class group) -->
              <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('subjects.classGroup') }}</label>
                <select
                  v-model="lessonForm.offering"
                  required
                  class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                >
                  <option :value="null" disabled>{{ $t('common.select') }}</option>
                  <option v-for="o in subject?.offerings" :key="o.id" :value="o.id">
                    {{ o.class_group.display_name }}
                  </option>
                </select>
              </div>
              <!-- Title -->
              <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('subjects.name') }}</label>
                <input
                  v-model="lessonForm.title"
                  type="text"
                  required
                  class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  :placeholder="$t('lessons.createTitle')"
                />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <!-- Date -->
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('lessons.date') }}</label>
                  <input
                    v-model="lessonForm.date"
                    type="text"
                    placeholder="YYYY-MM-DD"
                    pattern="\d{4}-\d{2}-\d{2}"
                    class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  />
                </div>
                <!-- Quarter -->
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('lessons.quarter') }}</label>
                  <select
                    v-model="lessonForm.quarter"
                    required
                    class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    <option v-for="q in [1, 2, 3, 4]" :key="q" :value="q">Q{{ q }}</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <!-- Unit -->
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('lessons.unit') }}</label>
                  <input
                    v-model.number="lessonForm.unit"
                    type="number"
                    min="1"
                    max="15"
                    required
                    class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  />
                </div>
                <!-- Order -->
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('lessons.order') }}</label>
                  <input
                    v-model.number="lessonForm.order"
                    type="number"
                    min="0"
                    class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  />
                </div>
              </div>
              <!-- Status -->
              <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('subjects.status') }}</label>
                <select
                  v-model="lessonForm.status"
                  class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                >
                  <option value="pending">{{ $t('lessons.statusPending') }}</option>
                  <option value="completed">{{ $t('lessons.statusCompleted') }}</option>
                  <option value="delayed">{{ $t('lessons.statusDelayed') }}</option>
                  <option value="on schedule">{{ $t('lessons.statusOnSchedule') }}</option>
                </select>
              </div>
              <!-- Description -->
              <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $t('subjects.description') }}</label>
                <textarea
                  v-model="lessonForm.description"
                  rows="2"
                  class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                />
              </div>
              <!-- Actions -->
              <div class="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  @click="showAddLessonModal = false"
                  class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
                >
                  {{ $t('common.cancel') }}
                </button>
                <button
                  type="submit"
                  :disabled="savingLesson"
                  class="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 transition"
                >
                  <Loader2 v-if="savingLesson" class="h-4 w-4 animate-spin" />
                  {{ $t('common.save') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </AdminLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import axios from 'axios'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  AlertCircle,
  RefreshCw,
  Loader2,
  Users,
  BookOpen,
  BarChart2,
  CheckCircle2,
  GraduationCap,
  User as UserIcon,
  Trophy,
  Plus,
  Copy,
  NotebookPen,
  X,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  ChartColumnBig,
} from 'lucide-vue-next'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import Breadcrumb from '@/components/ui/Breadcrumb.vue'
import Pagination from '@/components/ui/Pagination.vue'
import ClassStatisticsModal, { type StatisticsOfferingOption } from '@/components/analytics/ClassStatisticsModal.vue'
import { getSubjectDetailApi, getSubjectGradesApi } from '@/api/subjects'
import { createLessonApi, copyLessonApi, getLessonDetailApi } from '@/api/lessons'
import { useAuth } from '@/composables/useAuth'
import { useBackdropClose } from '@/composables/useBackdropClose'
import type { SubjectDetail, SubjectGrades } from '@/types/subject'
import { formatUserName } from '@/utils/userName'
import { formatLanguageGroup } from '@/utils/subjectLanguage'
import { toIsoDate } from '@/utils/attendanceWeeks'
import { currentIntlLocale } from '@/i18n'
import { useQuarterStore } from '@/stores/quarter'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { activeRoles } = useAuth()

const subjectId = computed(() => Number(route.params.id))

const subject = ref<SubjectDetail | null>(null)
const grades = ref<SubjectGrades | null>(null)
const loadingDetail = ref(false)
const loadingGrades = ref(false)
const detailError = ref<string | null>(null)
const quarterStore = useQuarterStore()
const activeQuarter = computed({
  get: () => quarterStore.quarter,
  set: quarterStore.setQuarter,
})
const activeClassGroup = ref(0)

/**
 * Every class this subject is taught to, as the heatmap's own picker.
 *
 * Labelled by class group rather than by subject: on this page the subject is
 * a given, and the class is the only thing that varies between offerings.
 */
const statisticsOfferings = computed<StatisticsOfferingOption[]>(() =>
  (subject.value?.offerings ?? []).map((offering) => ({
    offeringId: offering.id,
    label: offering.class_group.display_name,
    sublabel: subject.value?.name,
  }))
)

/**
 * The offering the class-group chips are filtering the gradebook to, so the
 * heatmap opens on the same class the reader is already looking at.
 *
 * `activeClassGroup` is `0` when no chip is selected — the gradebook then shows
 * every class, but a heatmap has to be one grid, so it falls back to the first.
 */
const activeOfferingId = computed<number | null>(() => {
  const offerings = subject.value?.offerings ?? []
  const selected = offerings.find((offering) => offering.class_group.id === activeClassGroup.value)
  return selected?.id ?? offerings[0]?.id ?? null
})

const canAddLesson = computed(() =>
  activeRoles.value.some((role) => ['admin', 'teacher', 'homeroom_teacher', 'supervisor', 'principal'].includes(role))
)
// `/homeworks/create` is gated to teachers, so admins/supervisors must not see the button.
const canAddHomework = computed(() =>
  activeRoles.value.some((role) => ['teacher', 'homeroom_teacher'].includes(role))
)

// ── Page actions menu ──────────────────────────────────────────────────────────

const statisticsOpen = ref(false)
const actionsOpen = ref(false)
const actionsRoot = ref<HTMLElement | null>(null)
const hasActions = computed(() =>
  canAddLesson.value || canAddHomework.value || statisticsOfferings.value.length > 0
)

function runAction(action: () => void) {
  actionsOpen.value = false
  action()
}

/** A click anywhere but the menu, or Escape, closes it. */
function onDocumentPointer(event: MouseEvent) {
  if (actionsOpen.value && !actionsRoot.value?.contains(event.target as Node)) actionsOpen.value = false
}

function onDocumentKey(event: KeyboardEvent) {
  if (event.key === 'Escape') actionsOpen.value = false
}

onMounted(() => {
  document.addEventListener('mousedown', onDocumentPointer)
  document.addEventListener('keydown', onDocumentKey)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentPointer)
  document.removeEventListener('keydown', onDocumentKey)
})

/** Opens the homework form with this subject preselected. */
function goToCreateHomework() {
  router.push({
    path: '/homeworks/create',
    query: subject.value?.name ? { subject: subject.value.name } : undefined,
  })
}

const showAddLessonModal = ref(false)
const addLessonBackdrop = useBackdropClose(() => { showAddLessonModal.value = false })
const savingLesson = ref(false)
const copyingFromLessonId = ref<number | null>(null)
const loadingCopySource = ref<number | null>(null)
const lessonForm = ref({
  offering: null as number | null,
  title: '',
  date: '',
  quarter: 1,
  unit: 1,
  order: 0,
  status: 'pending',
  description: '',
})

function openAddLessonModal() {
  copyingFromLessonId.value = null
  lessonForm.value = {
    offering: subject.value?.offerings[0]?.id ?? null,
    title: '',
    date: toIsoDate(new Date()),
    quarter: activeQuarter.value,
    unit: 1,
    order: 0,
    status: 'pending',
    description: '',
  }
  showAddLessonModal.value = true
}

async function openCopyLessonModal(lessonId: number) {
  loadingCopySource.value = lessonId
  try {
    const { data } = await getLessonDetailApi(lessonId)
    copyingFromLessonId.value = lessonId
    lessonForm.value = {
      offering: null,
      title: data.title,
      date: toIsoDate(new Date()),
      quarter: data.quarter,
      unit: data.unit,
      order: data.order,
      status: data.status,
      description: data.description ?? '',
    }
    showAddLessonModal.value = true
  } catch {
    // handled by global interceptor
  } finally {
    loadingCopySource.value = null
  }
}

function handleSubmitLesson() {
  return copyingFromLessonId.value ? handleCopyLesson() : handleCreateLesson()
}

async function handleCreateLesson() {
  if (!lessonForm.value.offering || !lessonForm.value.title) return
  savingLesson.value = true
  try {
    const { data } = await createLessonApi({
      offering: lessonForm.value.offering,
      title: lessonForm.value.title,
      date: lessonForm.value.date || undefined,
      quarter: lessonForm.value.quarter,
      unit: lessonForm.value.unit,
      order: lessonForm.value.order || undefined,
      status: lessonForm.value.status,
      description: lessonForm.value.description || undefined,
    })
    showAddLessonModal.value = false
    router.push(`/lessons/${data.id}`)
  } catch {
    // handled by global interceptor
  } finally {
    savingLesson.value = false
  }
}

async function handleCopyLesson() {
  if (!copyingFromLessonId.value || !lessonForm.value.offering || !lessonForm.value.title) return
  savingLesson.value = true
  try {
    const { data } = await copyLessonApi(copyingFromLessonId.value, {
      offering: lessonForm.value.offering,
      title: lessonForm.value.title,
      date: lessonForm.value.date || undefined,
      quarter: lessonForm.value.quarter,
      unit: lessonForm.value.unit,
      order: lessonForm.value.order || undefined,
      status: lessonForm.value.status,
      description: lessonForm.value.description || undefined,
    })
    showAddLessonModal.value = false
    copyingFromLessonId.value = null
    router.push(`/lessons/${data.id}`)
  } catch {
    // handled by global interceptor
  } finally {
    savingLesson.value = false
  }
}

// ── Data fetching ──────────────────────────────────────────────────────────────

async function fetchDetail() {
  loadingDetail.value = true
  detailError.value = null
  try {
    const { data } = await getSubjectDetailApi(subjectId.value, { quarter: activeQuarter.value })
    subject.value = data
  } catch (fetchError) {
    if (axios.isAxiosError(fetchError) && fetchError.response?.status === 404) {
      await router.replace('/subjects/active')
      return
    }
    detailError.value = t('common.noData')
  } finally {
    loadingDetail.value = false
  }
}

// Quarter and class chips can be clicked faster than the API answers; only the
// latest request may write `grades`, so an older one can't land on top of it.
let gradesRequestId = 0

async function fetchGrades(classGroupId: number, quarter: number) {
  const requestId = ++gradesRequestId
  loadingGrades.value = true
  try {
    const { data } = await getSubjectGradesApi(subjectId.value, { quarter, class_group_id: classGroupId })
    if (requestId === gradesRequestId) grades.value = data
  } catch {
    if (requestId === gradesRequestId) grades.value = null
  } finally {
    if (requestId === gradesRequestId) loadingGrades.value = false
  }
}

function selectClassGroup(g: number) {
  activeClassGroup.value = activeClassGroup.value === g ? 0 : g
  fetchGrades(activeClassGroup.value, activeQuarter.value)
}

async function selectQuarter(q: number) {
  activeQuarter.value = q
  grades.value = null
  subject.value = null
  await fetchDetail()
  // `0` is the all-classes view, which is a real fetch too — not "skip".
  await fetchGrades(activeClassGroup.value, activeQuarter.value)
}

// ── Computed helpers ───────────────────────────────────────────────────────────

const statsCards = computed(() => {
  if (!subject.value) return []
  const g = grades.value
  return [
    {
      label: t('subjects.studentsCount'),
      value: subject.value.students_count,
      icon: Users,
      iconBg: 'bg-brand-50 dark:bg-brand-500/10',
      iconColor: 'text-brand-500 dark:text-brand-400',
    },
    {
      label: t('lessons.title'),
      value: subject.value.lessons_count,
      icon: BookOpen,
      iconBg: 'bg-success-50 dark:bg-success-500/10',
      iconColor: 'text-success-600 dark:text-success-400',
    },
    {
      label: t('subjects.avgPoints'),
      value: g ? g.average_subject_points.toFixed(1) : '—',
      icon: BarChart2,
      iconBg: 'bg-warning-50 dark:bg-warning-500/10',
      iconColor: 'text-warning-600 dark:text-warning-400',
    },
    {
      label: t('subjects.completion'),
      value: g ? g.completion_percent.toFixed(0) + '%' : '—',
      icon: CheckCircle2,
      iconBg: 'bg-blue-light-50 dark:bg-blue-light-500/10',
      iconColor: 'text-blue-light-500 dark:text-blue-light-400',
    },
  ]
})

const sortedTopGrades = computed(() => {
  if (!grades.value) return []
  return [...grades.value.top_grades].sort((a, b) => b.grade - a.grade)
})

// ── Client-side pagination ─────────────────────────────────────────────────────
// `/subjects/<id>/grades/` returns every student at once, so both lists page
// over what's already loaded. Each list keeps its own page.

const gradebookPageSizes = [10, 25, 50]
const gradebookPage = ref(1)
const gradebookPageSize = ref(25)

const pagedGradebookStudents = computed(() => {
  const students = grades.value?.top_grades ?? []
  const start = (gradebookPage.value - 1) * gradebookPageSize.value
  return students.slice(start, start + gradebookPageSize.value)
})

function setGradebookPageSize(size: number) {
  gradebookPageSize.value = size
  gradebookPage.value = 1
}

const TOP_STUDENTS_PAGE_SIZE = 10
const topStudentsPage = ref(1)

const topStudentsPageCount = computed(() =>
  Math.max(1, Math.ceil(sortedTopGrades.value.length / TOP_STUDENTS_PAGE_SIZE))
)
const topStudentsOffset = computed(() => (topStudentsPage.value - 1) * TOP_STUDENTS_PAGE_SIZE)
const pagedTopStudents = computed(() =>
  sortedTopGrades.value.slice(topStudentsOffset.value, topStudentsOffset.value + TOP_STUDENTS_PAGE_SIZE)
)

// A new quarter or class is a different list — start both back on page 1.
watch(grades, () => {
  gradebookPage.value = 1
  topStudentsPage.value = 1
})

// lesson_avgs: Record<lessonId, Record<studentId, grade>>
function getCellGrade(lessonId: number, studentId: number): number | null {
  const lessonMap = grades.value?.lesson_avgs[String(lessonId)]
  if (!lessonMap) return null
  const val = lessonMap[String(studentId)]
  return val !== undefined ? val : null
}

// ── Style helpers ──────────────────────────────────────────────────────────────

function gradeCellClass(grade: number): string {
  if (grade > 80) return 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400'
  if (grade > 60) return 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-orange-400'
  return 'bg-error-50 text-error-700 dark:bg-error-500/15 dark:text-error-400'
}

function statusBadgeClass(status: string): string {
  const base = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium'
  switch (status) {
    case 'active':
      return `${base} bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400`
    case 'planned':
      return `${base} bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400`
    case 'archived':
      return `${base} bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-white/50`
    case 'disabled':
      return `${base} bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400`
    default:
      return `${base} bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-white/50`
  }
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: t('subjects.statusActive'),
    planned: t('subjects.statusPlanned'),
    archived: t('subjects.archive'),
    disabled: t('subjects.statusDisabled'),
  }
  return map[status] ?? status
}

function langBadgeClass(lang: string): string {
  const base = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium'
  switch (lang) {
    case 'kaz':
      return `${base} bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15 dark:text-blue-light-400`
    case 'rus':
      return `${base} bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-orange-400`
    case 'eng':
      return `${base} bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400`
    default:
      return `${base} bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-white/60`
  }
}

function rankBadgeClass(idx: number): string {
  if (idx === 0) return 'bg-warning-400 text-white'
  if (idx === 1) return 'bg-gray-400 text-white'
  if (idx === 2) return 'bg-orange-400 text-white'
  return 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-white/60'
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString(currentIntlLocale(), { day: '2-digit', month: 'short', year: 'numeric' })
}

// ── Lifecycle ──────────────────────────────────────────────────────────────────

onMounted(async () => {
  await quarterStore.load()
  await fetchDetail()
  await fetchGrades(activeClassGroup.value, activeQuarter.value)
})
</script>
