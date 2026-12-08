<template>
  <time v-if="value" :datetime="value">{{ formatter.format(new Date(value)) }}</time>
  <span v-else>{{ emptyLabel }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { currentIntlLocale } from '@/i18n'

withDefaults(defineProps<{ value: string | null; emptyLabel?: string }>(), { emptyLabel: '—' })
const formatter = computed(() => new Intl.DateTimeFormat(currentIntlLocale(), {
  dateStyle: 'medium',
  timeStyle: 'short',
}))
</script>
