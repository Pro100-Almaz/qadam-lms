<template>
  <div ref="rootRef" class="relative min-w-0">
    <label v-if="searchable && ariaLabel && !hideLabel" :for="triggerId" class="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-300">
      {{ ariaLabel }}
    </label>
    <button
      :id="triggerId"
      ref="triggerRef"
      type="button"
      :class="triggerClass ?? defaultTriggerClass"
      :disabled="disabled"
      :aria-label="searchable ? [ariaLabel, selectedLabel || placeholder].filter(Boolean).join(', ') : ariaLabel"
      :aria-controls="open ? listId : undefined"
      :title="selectedTitle || placeholder"
      aria-haspopup="listbox"
      :aria-expanded="open"
      @click="toggle"
      @keydown.esc="close"
      @keydown.down="openFromKeyboard"
    >
      <span class="flex min-w-0 flex-col">
        <span class="min-w-0 truncate">{{ selectedLabel || placeholder }}</span>
        <span v-if="selectedSublabel" class="min-w-0 truncate text-[11px] font-normal opacity-70">
          {{ selectedSublabel }}
        </span>
      </span>
      <ChevronDown
        v-if="!hideChevron"
        class="h-4 w-4 shrink-0 text-gray-400 transition-transform"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <!-- Teleported so the menu is never clipped by a scrolling table container. -->
    <Teleport to="body">
      <div
        v-if="open"
        ref="menuRef"
        class="fixed z-[100010] flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-theme-md dark:border-gray-700 dark:bg-gray-900"
        :style="menuStyle"
      >
        <div v-if="searchable" class="shrink-0 border-b border-gray-100 bg-white px-2 pt-1 pb-2 dark:border-gray-700 dark:bg-gray-900">
          <div class="relative">
            <Search aria-hidden="true" class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-gray-400" />
            <input ref="searchRef" v-model="query" type="text" role="combobox" autocomplete="off"
              aria-autocomplete="list" :aria-expanded="open" :aria-controls="listId"
              :aria-activedescendant="choices[activeIndex] ? optionId(activeIndex) : undefined"
              :aria-label="[t('common.search'), ariaLabel].join(' ')" :placeholder="t('common.search')"
              class="h-9 w-full rounded-md border border-gray-300 bg-white pr-2 pl-8 text-sm text-gray-800 focus:border-brand-400 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              @keydown="onSearchKeydown" />
          </div>
        </div>
        <div :id="listId" class="overflow-y-auto overscroll-contain" role="listbox" :aria-label="ariaLabel">
          <button
            v-for="(option, index) in choices"
            :id="optionId(index)"
            :key="option.value === null ? listId : option.value"
            type="button"
            role="option"
            :tabindex="searchable ? -1 : undefined"
            :aria-selected="option.value === modelValue"
            class="flex min-h-10 w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50 focus-visible:outline-brand-500 dark:text-gray-300 dark:hover:bg-white/5"
            :class="{ 'bg-brand-50 dark:bg-brand-500/10': searchable ? index === activeIndex : option.value === modelValue }"
            @click="pick(option.value)"
          >
            <span class="flex min-w-0 flex-col break-words">
              <span>{{ option.label }}</span>
              <span v-if="option.sublabel" class="text-xs text-gray-500 dark:text-gray-400">{{ option.sublabel }}</span>
            </span>
            <Check v-if="searchable && option.value === modelValue" aria-hidden="true" class="size-4 shrink-0 text-brand-500" />
          </button>
        </div>
        <p v-if="searchable && !choices.length" role="status" class="overflow-y-auto px-3 py-3 text-sm text-gray-500 dark:text-gray-400">
          {{ t('common.noMatchingOptions') }}
        </p>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch, type CSSProperties } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, ChevronDown, Search } from 'lucide-vue-next'

export interface SelectOption {
  value: number | string
  label: string
  /** Secondary line under the label, e.g. the teacher behind a subject. */
  sublabel?: string
}

const props = withDefaults(
  defineProps<{
    modelValue: number | string | null
    options: SelectOption[]
    placeholder?: string
    ariaLabel?: string
    searchable?: boolean
    hideLabel?: boolean
    disabled?: boolean
    clearable?: boolean
    clearLabel?: string
    /** Replaces the default trigger styling — used by grid cells. */
    triggerClass?: string
    hideChevron?: boolean
  }>(),
  { placeholder: '', clearLabel: '—' },
)

const emit = defineEmits<{
  'update:modelValue': [value: number | string | null]
}>()

const defaultTriggerClass =
  'flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3 text-left text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90'

const MENU_MAX_HEIGHT = 280
const GAP = 4

const { t } = useI18n()
const triggerId = useId()
const listId = `${triggerId}-list`
const optionId = (index: number) => `${listId}-option-${index}`
const searchRef = ref<HTMLInputElement | null>(null)
const query = ref('')
const activeIndex = ref(-1)
const choices = computed(() => {
  const options = props.clearable
    ? [{ value: null, label: props.clearLabel, sublabel: '' }, ...props.options]
    : props.options
  const term = query.value.trim().toLocaleLowerCase()
  return term ? options.filter(option =>
    [option.label, option.sublabel].some(text => text?.toLocaleLowerCase().includes(term)),
  ) : options
})
watch(query, () => { activeIndex.value = choices.value.length ? 0 : -1 })

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const menuStyle = ref<CSSProperties>({})

const selectedOption = computed(
  () => props.options.find(option => option.value === props.modelValue) ?? null,
)
const selectedLabel = computed(() => selectedOption.value?.label ?? '')
const selectedSublabel = computed(() => selectedOption.value?.sublabel ?? '')
const selectedTitle = computed(() =>
  [selectedLabel.value, selectedSublabel.value].filter(Boolean).join(' — '),
)

function updatePosition(): void {
  const trigger = triggerRef.value
  if (!trigger) return
  const rect = trigger.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom - GAP
  const spaceAbove = rect.top - GAP
  const dropDown = spaceBelow >= Math.min(MENU_MAX_HEIGHT, spaceAbove) || spaceBelow >= 180
  const maxHeight = Math.min(MENU_MAX_HEIGHT, dropDown ? spaceBelow : spaceAbove)

  const width = Math.max(rect.width, 160)
  const left = Math.min(Math.max(rect.left, 8), Math.max(window.innerWidth - width - 8, 8))

  menuStyle.value = {
    left: `${left}px`,
    width: `${width}px`,
    maxHeight: `${Math.max(maxHeight, 120)}px`,
    ...(dropDown
      ? { top: `${rect.bottom + GAP}px` }
      : { bottom: `${window.innerHeight - rect.top + GAP}px` }),
  }
}

function toggle(): void {
  if (props.disabled) return
  if (open.value) close()
  else openMenu()
}

function openFromKeyboard(event: KeyboardEvent): void {
  if (props.searchable) {
    event.preventDefault()
    openMenu()
  }
}

function openMenu(): void {
  if (open.value || props.disabled) return
  query.value = ''
  open.value = true
  updatePosition()
  if (props.searchable) nextTick(() => {
    activeIndex.value = choices.value.findIndex(option => option.value === props.modelValue)
    searchRef.value?.focus({ preventScroll: true })
    scrollToActive()
  })
}

function close(): void {
  open.value = false
}

function scrollToActive(): void {
  document.getElementById(optionId(activeIndex.value))?.scrollIntoView({ block: 'nearest' })
}

function onSearchKeydown(event: KeyboardEvent): void {
  if (event.isComposing) return
  if (event.key === 'Tab' || event.key === 'Escape') {
    close()
    triggerRef.value?.focus()
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    const option = choices.value[activeIndex.value]
    if (option) pick(option.value)
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const last = choices.value.length - 1
    activeIndex.value = event.key === 'ArrowDown' ? Math.min(activeIndex.value + 1, last) : Math.max(activeIndex.value - 1, 0)
    scrollToActive()
  }
}

function pick(value: number | string | null): void {
  close()
  if (props.searchable) triggerRef.value?.focus()
  emit('update:modelValue', value)
}

function onDocumentClick(event: MouseEvent): void {
  const target = event.target as Node
  if (rootRef.value?.contains(target) || menuRef.value?.contains(target)) return
  close()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') close()
}

watch(open, isOpen => {
  if (isOpen) {
    document.addEventListener('click', onDocumentClick, true)
    document.addEventListener('keydown', onKeydown)
    // `true` catches scrolling inside the table container, not just the page.
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
  } else {
    document.removeEventListener('click', onDocumentClick, true)
    document.removeEventListener('keydown', onKeydown)
    window.removeEventListener('scroll', updatePosition, true)
    window.removeEventListener('resize', updatePosition)
  }
})

watch(
  () => props.disabled,
  disabled => {
    if (disabled) close()
  },
)

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick, true)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', updatePosition, true)
  window.removeEventListener('resize', updatePosition)
})
</script>
