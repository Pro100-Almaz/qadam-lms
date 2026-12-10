<template>
  <StatePanel v-if="!offerings || failed" :loading="!offerings && !failed"
    :error="failed ? t('assignments.loadError') : ''" @retry="load" />
  <div v-else class="space-y-3">
    <div class="flex justify-end">
      <GradeReportButton :classes="reportClasses" :default-class-group-id="group.id"
        allow-student-scope allow-layout-choice />
    </div>
    <ClassGradingSection :class-group-id="group.id" :class-group-name="group.name" :offerings="offerings" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import StatePanel from '@/components/analytics/StatePanel.vue'
import GradeReportButton from '@/components/grading/GradeReportButton.vue'
import ClassGradingSection from '@/components/grading/ClassGradingSection.vue'
import { getHomeroomOfferings, type HomeroomGroup } from '@/api/homeroomRecords'
import type { HomeroomClassOffering } from '@/types/teacherDashboard'
import { useQuarterStore } from '@/stores/quarter'

const props = defineProps<{ group: HomeroomGroup }>()
const { t } = useI18n()
const quarter = useQuarterStore()
const offerings = ref<HomeroomClassOffering[] | null>(null)
const failed = ref(false)
let requestId = 0

const reportClasses = computed(() => {
  const subjects = new Map<number, string>()
  for (const offering of offerings.value ?? []) {
    subjects.set(offering.subject_id, offering.subject_name)
  }
  return [{
    classGroupId: props.group.id,
    displayName: props.group.name,
    subjects: Array.from(subjects, ([id, name]) => ({ id, name })),
  }]
})

async function load() {
  const request = ++requestId
  failed.value = false
  try {
    const result = await getHomeroomOfferings(props.group.id, quarter.quarter)
    if (request === requestId) offerings.value = result
  } catch {
    if (request === requestId) failed.value = true
  }
}

watch(() => quarter.quarter, load, { immediate: true })
</script>
