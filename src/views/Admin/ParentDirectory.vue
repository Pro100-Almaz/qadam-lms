<template>
  <AdminLayout>
    <div class="space-y-6">
      <header>
        <h1 class="text-2xl font-semibold text-gray-800 dark:text-white/90">{{ t('parents.title') }}</h1>
        <p v-if="!loading && !error" class="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {{ t('common.total') }}: {{ count }}
        </p>
      </header>

      <div class="flex flex-wrap gap-3">
        <div class="relative w-full sm:w-64">
          <Search aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="search"
            :aria-label="t('common.search')"
            :placeholder="t('common.search')"
            class="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
            @input="scheduleSearch"
          />
        </div>
        <SelectMenu
          class="w-full sm:w-56"
          :model-value="group || null"
          :options="classOptions"
          :aria-label="t('nav.classGroups')"
          :placeholder="t('students.allClasses')"
          clearable
          :clear-label="t('students.allClasses')"
          @update:model-value="value => update({ class_group: value === null ? undefined : String(value) })"
        />
      </div>
      <p v-if="classError" role="alert" class="text-sm text-error-600 dark:text-error-400">{{ t('parents.classError') }} <button class="ml-2 font-medium underline" @click="loadGroups">{{ t('common.retry') }}</button></p>
      <p v-if="loading" role="status" class="py-10 text-center text-sm text-gray-500 dark:text-gray-400">{{ t('common.loading') }}</p>
      <p v-else-if="error" role="alert" class="text-sm text-error-600 dark:text-error-400">{{ t('parents.error') }} <button class="ml-2 font-medium underline" @click="load">{{ t('common.retry') }}</button></p>
      <template v-else>
        <div class="custom-scrollbar max-w-full overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <table class="w-full min-w-[800px] text-left text-sm text-gray-700 dark:text-gray-300">
            <thead class="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <tr><th v-for="key in columns" :key="key" scope="col" class="px-5 py-3.5 font-medium">{{ t(key) }}</th></tr>
            </thead>
            <tbody>
              <tr v-for="parent in parents" :key="parent.user_id" class="cursor-pointer border-b border-gray-100 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800"
                @click="router.push(profile(parent.user_id))">
                <td class="px-5 py-4"><RouterLink :to="profile(parent.user_id)" class="font-medium text-brand-600 hover:underline dark:text-brand-400" @click.stop>{{ parent.full_name || '—' }}</RouterLink></td>
                <td class="px-5 py-4"><ul v-if="parent.children.length" class="space-y-1">
                    <li v-for="child in parent.children" :key="child.user_id">{{ child.full_name }}</li>
                  </ul>
                  <span v-else>—</span></td>
                <td class="px-5 py-4">{{ parent.phone_number || '—' }}</td>
                <td class="px-5 py-4">{{ parent.email || '—' }}</td>
                <td class="px-5 py-4"><LastSeenAt :value="parent.last_seen_at" /></td>
              </tr>
              <tr v-if="!count">
                <td :colspan="columns.length" class="px-5 py-10 text-center text-gray-500 dark:text-gray-400">{{ t('parents.empty') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Pagination v-if="count" :total="count" :current-page="page" :page-size="size" :page-sizes="[10, 20, 50, 100]"
          @update:current-page="value => update({ page: String(value) })"
          @update:page-size="value => update({ page_size: String(value) })" />
      </template>
    </div>
  </AdminLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Search } from 'lucide-vue-next'
import SelectMenu from '@/components/ui/SelectMenu.vue'
import LastSeenAt from '@/components/common/LastSeenAt.vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import Pagination from '@/components/ui/Pagination.vue'
import { getClassGroupsApi } from '@/api/academic'
import { getParents, type ParentRecord } from '@/api/parents'
import type { ClassGroup } from '@/types/academic'

const { t } = useI18n()
const columns = ['students.fullName', 'parents.children', 'teachers.phone', 'teachers.email', 'parents.lastSeen']
const route = useRoute()
const router = useRouter()
const queryText = (key: string) => typeof route.query[key] === 'string' ? route.query[key] as string : ''
const group = computed(() => queryText('class_group'))
const page = computed(() => Math.max(1, Number(queryText('page')) || 1))
const size = computed(() => Number(queryText('page_size')) || 20)
const search = ref(queryText('search'))
const parents = ref<ParentRecord[]>([])
const groups = ref<ClassGroup[]>([])
const classOptions = computed(() => groups.value.map(item => ({
  value: String(item.id),
  label: `${item.display_name} · ${item.academic_year.year}`,
})))
const count = ref(0)
const loading = ref(true)
const error = ref(false)
const classError = ref(false)
let version = 0
let timer: ReturnType<typeof setTimeout>
const profile = (userId: number) => ({ name: 'AdminParentProfile', params: { userId }, query: route.query })

function update(changes: Record<string, string | undefined>) {
  clearTimeout(timer)
  void router.replace({ query: { ...route.query, page: undefined, search: search.value.trim() || undefined, ...changes } })
}
function scheduleSearch() {
  clearTimeout(timer)
  timer = setTimeout(() => update({}), 300)
}
async function loadGroups() {
  classError.value = false
  try { groups.value = (await getClassGroupsApi()).data }
  catch { classError.value = true }
}
async function load() {
  const current = ++version
  loading.value = true
  error.value = false
  try {
    const data = await getParents({ search: queryText('search'), class_group: group.value || undefined, page: page.value, page_size: size.value })
    if (current !== version) return
    parents.value = data.results
    count.value = data.count
  } catch { if (current === version) error.value = true }
  finally { if (current === version) loading.value = false }
}
watch(() => route.fullPath, () => {
  if (route.name !== 'AdminParents') return
  clearTimeout(timer)
  search.value = queryText('search')
  void load()
}, { immediate: true })
onMounted(loadGroups)
onBeforeUnmount(() => { clearTimeout(timer); version++ })
</script>
