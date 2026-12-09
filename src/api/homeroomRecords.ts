import api from './client'
import type { HomeroomClassOffering } from '@/types/teacherDashboard'
import type { AchievementCategory } from '@/types/achievement'

export type RecordKind = 'wellbeing' | 'achievements' | 'reading'
export interface HomeroomGroup { id: number; name: string }
export interface RosterEntry {
  student_id: number
  name: string
  latest: { id: number; name: string; score: number }
    | { id: number; category: AchievementCategory; description: string }
    | { id: number; title: string; pages_read: number }
    | null
}

export async function getHomerooms() {
  return (await api.get<HomeroomGroup[]>('/homeroom/my-classes/')).data
}

export async function getRoster(groupId: number, kind: RecordKind) {
  return (await api.get<RosterEntry[]>(`/homeroom/my-classes/${groupId}/records/`, { params: { kind } })).data
}

export async function getHomeroomOfferings(groupId: number, quarter: number) {
  return (await api.get<HomeroomClassOffering[]>(`/homeroom/my-classes/${groupId}/offerings/`, {
    params: { quarter },
  })).data
}
