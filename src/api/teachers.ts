import api from './client'
import { type PaginatedResponse } from './client'
import type { Teacher, TeacherDetail, UpdateTeacherRequest } from '@/types/teacher'

export async function getTeachersApi() {
  const { data } = await api.get<PaginatedResponse<Teacher>>('/teachers/')
  return { data: data.results }
}

export function getTeacherDetailApi(userId: number) {
  return api.get<TeacherDetail>(`/teachers/${userId}/`)
}

export function updateTeacherApi(teacherPk: number, data: UpdateTeacherRequest) {
  return api.patch<Teacher>(`/teachers/${teacherPk}/update/`, data)
}

export async function getParentTeachersApi() {
  const { data } = await api.get<PaginatedResponse<Teacher>>('/parent/teachers/')
  return { data: data.results }
}

export interface Fulfillment {
  available: number
  completed: number
  missing_dates: boolean
  unknown_author: boolean
}

interface TeacherMetrics {
  attendance: Fulfillment
  grading: Fulfillment
}

export interface TeacherStatistics {
  year: string | null
  overall: TeacherMetrics
  rows: (TeacherMetrics & { id: number; subject: string; class_group: string })[]
  categories: { code: string; name: string }[]
}

export function getTeacherStatistics(userId: number, quarter: number | null, category: string) {
  return api.get<TeacherStatistics>(`/teachers/${userId}/statistics/`, {
    params: { quarter: quarter ?? undefined, category: category || undefined },
  })
}
