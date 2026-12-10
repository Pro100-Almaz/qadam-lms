<template>
  <aside
    :class="[
      'fixed left-0 top-0 flex h-dvh flex-col border-r border-gray-200 bg-white px-5 text-gray-900 transition-all duration-300 ease-in-out z-99999 dark:border-gray-800 dark:bg-gray-900',
      {
        'lg:w-[290px]': isExpanded || isMobileOpen || isHovered,
        'lg:w-[90px]': !isExpanded && !isHovered,
        'translate-x-0 w-[290px]': isMobileOpen,
        '-translate-x-full': !isMobileOpen,
        'lg:translate-x-0': true,
      },
    ]"
    @mouseenter="!isExpanded && (isHovered = true)"
    @mouseleave="isHovered = false"
  >
    <div
      :class="[
        'py-8 flex items-center',
        !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start',
      ]"
    >
      <router-link to="/" class="flex items-center" @click="closeMobileSidebar">
        <template v-if="isExpanded || isHovered || isMobileOpen">
          <img
            class="h-10 w-auto dark:hidden"
            src="/images/logo/logo.svg"
            alt="Qadam School"
          />
          <img
            class="hidden h-10 w-auto dark:block"
            src="/images/logo/logo-dark.svg"
            alt="Qadam School"
          />
        </template>
        <img
          v-else
          class="h-9 w-9"
          src="/images/logo/logo-icon.svg"
          alt="Qadam School"
        />
      </router-link>
      <!-- The header — and its menu toggle — sits under the backdrop while the
           mobile sidebar is open, so the sidebar carries its own close. -->
      <button
        type="button"
        class="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 lg:hidden"
        :aria-label="t('common.cancel')"
        @click="closeMobileSidebar"
      >
        <X class="h-5 w-5" />
      </button>
    </div>
    <div
      class="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-4 duration-300 ease-linear no-scrollbar"
    >
      <nav class="mb-6">
        <div class="flex flex-col gap-4">
          <div v-for="(menuGroup, groupIndex) in menuGroups" :key="groupIndex">
            <h2
              :class="[
                'mb-4 text-xs uppercase flex leading-[20px] text-gray-400',
                !isExpanded && !isHovered
                  ? 'lg:justify-center'
                  : 'justify-start',
              ]"
            >
              <template v-if="isExpanded || isHovered || isMobileOpen">
                {{ menuGroup.title }}
              </template>
              <HorizontalDots v-else />
            </h2>
            <ul class="flex flex-col gap-4">
              <li v-for="(item, index) in menuGroup.items" :key="item.name">
                <button
                  v-if="item.subItems"
                  @click="toggleSubmenu(groupIndex, index)"
                  :class="[
                    'menu-item group w-full',
                    {
                      'menu-item-active': isSubmenuOpen(groupIndex, index),
                      'menu-item-inactive': !isSubmenuOpen(groupIndex, index),
                    },
                    !isExpanded && !isHovered
                      ? 'lg:justify-center'
                      : 'lg:justify-start',
                  ]"
                >
                  <span
                    :class="[
                      isSubmenuOpen(groupIndex, index)
                        ? 'menu-item-icon-active'
                        : 'menu-item-icon-inactive',
                    ]"
                  >
                    <component :is="item.icon" />
                  </span>
                  <span
                    v-if="isExpanded || isHovered || isMobileOpen"
                    class="menu-item-text"
                    >{{ item.name }}</span
                  >
                  <ChevronDownIcon
                    v-if="isExpanded || isHovered || isMobileOpen"
                    :class="[
                      'ml-auto w-5 h-5 transition-transform duration-200',
                      {
                        'rotate-180 text-brand-500': isSubmenuOpen(
                          groupIndex,
                          index
                        ),
                      },
                    ]"
                  />
                </button>
                <router-link
                  v-else-if="item.path"
                  @click="closeMobileSidebar"
                  :to="item.path"
                  :class="[
                    'menu-item group',
                    {
                      'menu-item-active': isActive(item.path),
                      'menu-item-inactive': !isActive(item.path),
                    },
                  ]"
                >
                  <span
                    :class="[
                      isActive(item.path)
                        ? 'menu-item-icon-active'
                        : 'menu-item-icon-inactive',
                    ]"
                  >
                    <component :is="item.icon" />
                  </span>
                  <span
                    v-if="isExpanded || isHovered || isMobileOpen"
                    class="menu-item-text"
                    >{{ item.name }}</span
                  >
                </router-link>
                <transition
                  @enter="startTransition"
                  @after-enter="endTransition"
                  @before-leave="startTransition"
                  @after-leave="endTransition"
                >
                  <div
                    v-show="
                      isSubmenuOpen(groupIndex, index) &&
                      (isExpanded || isHovered || isMobileOpen)
                    "
                  >
                    <ul class="mt-2 space-y-1 ml-9">
                      <li v-for="subItem in item.subItems" :key="subItem.name">
                        <router-link
                          :to="subItem.path"
                          @click="closeMobileSidebar"
                          :class="[
                            'menu-dropdown-item',
                            {
                              'menu-dropdown-item-active': isActive(
                                subItem.path
                              ),
                              'menu-dropdown-item-inactive': !isActive(
                                subItem.path
                              ),
                            },
                          ]"
                        >
                          {{ subItem.name }}
                          <span class="flex items-center gap-1 ml-auto">
                            <span
                              v-if="subItem.new"
                              :class="[
                                'menu-dropdown-badge',
                                {
                                  'menu-dropdown-badge-active': isActive(
                                    subItem.path
                                  ),
                                  'menu-dropdown-badge-inactive': !isActive(
                                    subItem.path
                                  ),
                                },
                              ]"
                            >
                              new
                            </span>
                            <span
                              v-if="subItem.pro"
                              :class="[
                                'menu-dropdown-badge',
                                {
                                  'menu-dropdown-badge-active': isActive(
                                    subItem.path
                                  ),
                                  'menu-dropdown-badge-inactive': !isActive(
                                    subItem.path
                                  ),
                                },
                              ]"
                            >
                              pro
                            </span>
                          </span>
                        </router-link>
                      </li>
                    </ul>
                  </div>
                </transition>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useHomerooms } from '@/stores/homerooms'
import { computed, watch, type Component } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import {
  BookOpen,
  GraduationCap,
  Users,
  CalendarDays,
  ClipboardList,
  ChartColumn,
  School,
  LayoutDashboard,
  Briefcase,
  Puzzle,
  CalendarCog,
  CalendarClock,
  NotebookPen,
  X,
} from "lucide-vue-next";

import {
  ChevronDownIcon,
  HorizontalDots,
} from "../../icons";
import { useSidebar } from "@/composables/useSidebar";
import { useAuth } from "@/composables/useAuth";
import type { UserRole } from "@/types/auth";

interface MenuSubItem {
  name: string;
  path: string;
  new?: boolean;
  pro?: boolean;
}

interface MenuItem {
  icon: Component;
  name: string;
  path?: string;
  subItems?: MenuSubItem[];
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const route = useRoute();
const homerooms = useHomerooms();
const { t } = useI18n();
const { activeRoles: roles } = useAuth();

const { isExpanded, isMobileOpen, isHovered, openSubmenu, toggleMobileSidebar } = useSidebar();

const isStudent = computed(() => roles.value?.includes('student'));
const isParent = computed(() => roles.value?.includes('parent'));
const isClubManager = computed(() => roles.value?.includes('clubmanager'));
const isPsychologist = computed(() => roles.value?.includes('psychologist'));

const isAdmin = computed(() => (['admin', 'supervisor', 'principal'] as UserRole[]).some(role => roles.value?.includes(role)));
const isTeacher = computed(() => (['teacher', 'homeroom_teacher'] as UserRole[]).some(role => roles.value?.includes(role)));

// The teachers' lesson calendar is staff-only; students and parents have no
// business in it.
const isStaff = computed(() => ([
  'admin',
  'supervisor',
  'principal',
  'teacher',
  'homeroom_teacher',
  'clubmanager',
  'psychologist',
] as UserRole[]).some(role => roles.value?.includes(role)));

// With the teachers' calendar gone only the common timetable is left, so it
// stands on its own instead of as a lone sub-item.
const ownScheduleItem = computed<MenuItem>(() => ({
  icon: CalendarClock,
  name: t("nav.schedule"),
  path: "/timetable",
}));

const scheduleItem = computed<MenuItem>(() =>
  isStaff.value
    ? {
        icon: CalendarDays,
        name: t("nav.lessons"),
        subItems: [
          { name: t("nav.timetable"), path: "/timetable" },
          { name: t("nav.lessonCalendar"), path: "/lessons" },
        ],
      }
    : ownScheduleItem.value
);

const menuGroups = computed<MenuGroup[]>(() => {
  if (isStudent.value) {
    return [
      {
        title: t("nav.personal"),
        items: [
          {
            icon: BookOpen,
            name: t("nav.mySubjects"),
            path: "/my-subjects",
          },
          {
            icon: NotebookPen,
            name: t("nav.myHomeworks"),
            path: "/my-homeworks",
          },
          ownScheduleItem.value,
          {
            icon: Users,
            name: t("nav.myTeachers"),
            path: "/my-teachers",
          },
          {
            icon: GraduationCap,
            name: t("nav.myClassmates"),
            path: "/my-classmates",
          },
        ],
      },
    ];
  }

  if (isParent.value) {
    return [
      {
        title: t("nav.personal"),
        items: [
          {
            icon: GraduationCap,
            name: t("nav.myChildren"),
            path: "/my-children",
          },
          ownScheduleItem.value,
          {
            icon: Users,
            name: t("nav.myTeachers"),
            path: "/parent-teachers",
          },
        ],
      },
    ];
  }

  const menu: MenuGroup[] = [];
  const managementItems: MenuItem[] = [];
  const personalItems: MenuItem[] = [];

  if (isTeacher.value) {
    personalItems.push({
      icon: LayoutDashboard,
      name: t("nav.teacherDashboard"),
      path: "/teacher",
    },
    {
      icon: Briefcase,
      name: t("nav.workload"),
      path: "/teacher/workload",
    },
    ...(homerooms.groups.length ? [{ icon: Users, name: t("nav.myClass"), path: "/teacher/my-class" }] : []),
    {
      icon: ClipboardList,
      name: t("nav.myLessons"),
      path: "/my-lessons",
    });
  }

  if (isAdmin.value || isTeacher.value) {
    managementItems.push({
      icon: BookOpen,
      name: "APM",
      subItems: [
        { name: t("nav.subjectsActive"), path: "/subjects/active" },
        { name: t("nav.subjectsProcessing"), path: "/subjects/processing" },
        { name: t("nav.subjectsArchived"), path: "/subjects/archived" },
      ],
    },
    scheduleItem.value,
    ...(isTeacher.value
      ? [
          {
            icon: ClipboardList,
            name: t("nav.lessonItems"),
            subItems: [
              { name: t("nav.attendance"), path: "/attendance" },
              { name: t("nav.grading"), path: "/grading" },
              { name: t("nav.homeworks"), path: "/homeworks" },
            ],
          },
        ]
      : []),
    // Homeroom teachers get in too — the free entries on their class's week
    // (breaks, clubs) are theirs to place.
    ...(isAdmin.value || roles.value?.includes('homeroom_teacher')
      ? [
          {
            icon: CalendarCog,
            name: t("nav.scheduleBuilder"),
            path: "/schedule-builder",
          },
        ]
      : []),
    );
  }

  if (isTeacher.value && !isAdmin.value) {
    managementItems.push({
      icon: Users,
      name: t("nav.teachers"),
      path: "/teachers",
    });
  }

  if (!isAdmin.value && (isPsychologist.value || isTeacher.value)) {
    managementItems.push({
      icon: GraduationCap,
      name: t("nav.students"),
      path: "/students",
    });
  }

  if (isClubManager.value) {
    menu.push({
      title: t("nav.management"),
      items: [
        {
          icon: Puzzle,
          name: t("nav.clubs"),
          path: "/clubs",
        },
      ],
    });
  }

  if (isAdmin.value) {
    managementItems.push(
      { icon: BookOpen, name: t("nav.subjects"), path: "/admin/subjects" },
      { icon: ChartColumn, name: t("nav.analytics"), path: "/admin/analytics" },
      {
        icon: Users,
        name: t("nav.users"),
        subItems: [
          { name: t("nav.staff"), path: "/teachers" },
          { name: t("nav.parent"), path: "/admin/users/parents" },
          { name: t("nav.students"), path: "/students" },
          { name: t("nav.addNewUser"), path: "/register" },
        ],
      },
      {
        icon: School,
        name: t("nav.classGroups"),
        subItems: [
          { name: t("nav.enrollment"), path: "/admin/class-groups/enrollment" },
          { name: t("nav.subjects"), path: "/admin/class-groups/subjects" },
        ],
      },
    );
  }

  if (managementItems.length > 0) {
    menu.push({
      title: t("nav.management"),
      items: managementItems,
    });
  }
  if (personalItems.length > 0) {
    menu.push({
      title: t("nav.personal"),
      items: personalItems,
    });
  }
  return menu;
});

const isActive = (path?: string) =>
  route.path === path
  || (['/clubs', '/homeworks', '/grading', '/admin/users/parents', '/teachers', '/students'].includes(path ?? '') && route.path.startsWith(`${path}/`));

const toggleSubmenu = (groupIndex: number, itemIndex: number) => {
  const key = `${groupIndex}-${itemIndex}`;
  openSubmenu.value = openSubmenu.value === key ? null : key;
};

const closeMobileSidebar = () => {
  if (isMobileOpen.value) toggleMobileSidebar();
};

watch(() => route.fullPath, closeMobileSidebar);

const isAnySubmenuRouteActive = computed(() => {
  return menuGroups.value.some((group) =>
    group.items.some(
      (item) =>
        item.subItems && item.subItems.some((subItem) => isActive(subItem.path))
    )
  );
});

const isSubmenuOpen = (groupIndex: number, itemIndex: number) => {
  const key = `${groupIndex}-${itemIndex}`;
  return (
    openSubmenu.value === key ||
    (isAnySubmenuRouteActive.value &&
      menuGroups.value[groupIndex].items[itemIndex].subItems?.some((subItem) =>
        isActive(subItem.path)
      ))
  );
};

const startTransition = (element: Element) => {
  const el = element as HTMLElement;
  el.style.height = "auto";
  const height = el.scrollHeight;
  el.style.height = "0px";
  el.offsetHeight; // force reflow
  el.style.height = height + "px";
};

const endTransition = (element: Element) => {
  (element as HTMLElement).style.height = "";
};
</script>
