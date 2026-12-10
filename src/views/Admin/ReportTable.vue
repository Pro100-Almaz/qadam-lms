<template>
  <div :aria-busy="loading">
    <div class="overflow-x-auto">
      <table class="report-table">
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.key" scope="col"
              :class="{ 'text-right': column.align === 'right' }"
              :aria-sort="sortKey === column.key ? (descending ? 'descending' : 'ascending') : undefined">
              <button type="button" class="inline-flex min-h-8 max-w-full items-center gap-1 rounded text-inherit hover:text-brand-600 focus-visible:outline-brand-500 dark:hover:text-brand-300"
                :class="column.align === 'right' ? 'text-right' : 'text-left'" @click="sortBy(column.key)">
                {{ t(column.label) }}
                <component :is="sortKey !== column.key ? ArrowUpDown : descending ? ArrowDown : ArrowUp"
                  class="size-3.5 shrink-0" :class="{ 'text-gray-400': sortKey !== column.key }" aria-hidden="true" />
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading || !rows.length">
            <td :colspan="columns.length" class="text-center text-gray-500" role="status">
              {{ t(loading ? 'common.loading' : 'common.noData') }}
            </td>
          </tr>
          <slot v-else :rows="rows" />
        </tbody>
      </table>
    </div>
    <Pagination v-if="pagination.count" class="report-pagination border-t border-gray-100 p-4 dark:border-gray-800"
      :total="pagination.count" :current-page="loading ? query.page : pagination.page"
      :page-size="query.page_size" @update:current-page="page => query = { ...query, page }"
      @update:page-size="size => query = { ...query, page_size: size, page: 1 }" />
  </div>
</template>

<script setup lang="ts" generic="Row">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-vue-next'
import type { PageTotals, TableQuery } from '@/api/adminAnalytics'
import Pagination from '@/components/ui/Pagination.vue'

defineProps<{
  rows: Row[]
  columns: readonly { key: string; label: string; align?: 'right' }[]
  pagination: PageTotals
  loading: boolean
}>()
defineSlots<{ default(props: { rows: Row[] }): unknown }>()
const query = defineModel<TableQuery>('query', { required: true })
const { t } = useI18n()
const descending = computed(() => query.value.ordering.startsWith('-'))
const sortKey = computed(() => query.value.ordering.replace(/^-/, ''))

function sortBy(column: string) {
  const ordering = query.value.ordering === column ? '-' + column : column
  query.value = { ...query.value, ordering, page: 1 }
}
</script>

<style scoped>
.report-pagination { flex-wrap: wrap; }
.report-pagination :deep(> div:last-child) { flex-wrap: wrap; }
</style>
