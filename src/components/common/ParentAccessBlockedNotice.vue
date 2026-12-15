<template>
  <div
    role="alert"
    class="flex flex-col items-center justify-center rounded-xl border border-warning-200 bg-warning-50 px-6 py-12 text-center dark:border-warning-500/20 dark:bg-warning-500/10"
  >
    <div class="flex h-16 w-16 items-center justify-center rounded-full bg-warning-100 dark:bg-warning-500/20">
      <Lock class="h-8 w-8 text-warning-600 dark:text-warning-400" />
    </div>
    <h2 class="mt-4 text-base font-semibold text-gray-800 dark:text-white/90">{{ t('parentAccess.title') }}</h2>
    <p class="mt-1 max-w-md text-sm text-gray-600 dark:text-gray-400">{{ t('parentAccess.blocked') }}</p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Lock } from 'lucide-vue-next'

const { t } = useI18n()
</script>
