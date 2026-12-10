import api from './client'
import type { Fulfillment, TeacherStatistics } from './teachers'

export interface NamedRow {
  id: number
  name: string
}

export type FillMetric = keyof TeacherStatistics['overall']
export type TeacherFillRow = NamedRow & Record<FillMetric, Fulfillment>
type Categories = TeacherStatistics['categories']
export type ReportName = keyof ReportData

interface AttendanceTotals {
  absent: number
  recorded: number
  attendance_rate: number | null
}

export interface ResultRow {
  id: number
  subject_id: number
  subject: string
  class_id: number
  class_group: string
  graded: number
  possible: number
  mean_score: number | null
}

interface ReportData {
  'teacher-fill': { rows: TeacherFillRow[]; categories: Categories }
  'student-attendance': {
    rows: (NamedRow & AttendanceTotals)[]
    months: ({ month: string } & AttendanceTotals)[]
  }
  'assignment-results': { rows: ResultRow[]; categories: Categories }
  'teaching-workload': { rows: (NamedRow & { hours: number | null; classes: number; offerings: number })[] }
}

export type SchoolReport = {
  [K in ReportName]: ReportData[K] & { kind: K; year: string | null }
}[ReportName]

export async function getSchoolReport<K extends ReportName>(kind: K, quarter: number | null, category: string) {
  const { data } = await api.get<ReportData[K] & { year: string | null }>(`/analytics/admin/${kind}/`, {
    params: { quarter: quarter ?? undefined, category: category || undefined },
  })
  return { ...data, kind } as SchoolReport
}
