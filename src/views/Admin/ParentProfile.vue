<template>
  <AdminLayout>
    <RouterLink :to="{ name: 'AdminParents', query: route.query }" class="text-sm text-brand-600">← {{ t('parents.title') }}</RouterLink>
    <h1 class="my-4 text-2xl font-semibold dark:text-white">{{ parent?.full_name || t('parents.profile') }}</h1>
    <p v-if="loading" role="status">{{ t('common.loading') }}</p>
    <p v-else-if="error" role="alert">{{ t('parents.error') }} <button @click="load">{{ t('common.retry') }}</button></p>
    <dl v-else-if="parent" class="grid gap-5 rounded-xl border border-gray-200 bg-white p-6 sm:grid-cols-2 dark:border-gray-800 dark:bg-gray-900 dark:text-white">
      <div><dt class="text-sm text-gray-500">{{ t('teachers.phone') }}</dt><dd>{{ parent.phone_number || '—' }}</dd></div>
      <div><dt class="text-sm text-gray-500">{{ t('teachers.email') }}</dt><dd>{{ parent.email || '—' }}</dd></div>
      <div><dt class="text-sm text-gray-500">{{ t('parents.lastSeen') }}</dt><dd><LastSeenAt :value="parent.last_seen_at" :empty-label="t('parents.unseen')" /></dd></div>
      <div><dt class="text-sm text-gray-500">{{ t('parents.children') }}</dt>
        <dd v-if="parent.children.length"><ul><li v-for="child in parent.children" :key="child.user_id"><RouterLink class="text-brand-600" :to="{ name: 'StudentDetail', params: { userId: child.user_id } }">{{ child.full_name }}</RouterLink></li></ul></dd>
        <dd v-else>—</dd>
      </div>
    </dl>
  </AdminLayout>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LastSeenAt from '@/components/common/LastSeenAt.vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import { getParent, type ParentRecord } from '@/api/parents'

const route = useRoute()
const { t } = useI18n()
const parent = ref<ParentRecord>()
const loading = ref(true)
const error = ref(false)
let version = 0
async function load() {
  const current = ++version
  parent.value = undefined
  loading.value = true
  error.value = false
  try {
    const data = await getParent(String(route.params.userId))
    if (current === version) parent.value = data
  } catch { if (current === version) error.value = true }
  finally { if (current === version) loading.value = false }
}
watch(() => route.params.userId, id => { if (id) void load() }, { immediate: true })
</script>
