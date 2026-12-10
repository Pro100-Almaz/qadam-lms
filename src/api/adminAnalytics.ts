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

export interface TableQuery {
  page: number
  page_size: number
  ordering: string
}

export interface PageTotals {
  count: number
  page: number
  page_size: number
}

interface FilterOption {
  value: number
  label: string
}

interface ReportData {
  'teacher-fill': { rows: TeacherFillRow[]; grading: PageTotals & { rows: TeacherFillRow[] }; categories: Categories }
  'student-attendance': {
    rows: (NamedRow & AttendanceTotals)[]
    months: ({ month: string } & AttendanceTotals)[]
  }
  'assignment-results': { rows: ResultRow[]; categories: Categories; classes: FilterOption[]; subjects: FilterOption[] }
  'teaching-workload': { max_hours: number; rows: (NamedRow & { hours: number | null; classes: number; offerings: number })[] }
}

export type SchoolReport = {
  [K in ReportName]: ReportData[K] & PageTotals & { kind: K; year: string | null }
}[ReportName]

interface ReportQuery extends TableQuery {
  quarter?: number
  category?: string
  subject_id?: number
  class_id?: number
  search?: string
  grading_page?: number
  grading_page_size?: number
  grading_ordering?: string
}

export async function getSchoolReport<K extends ReportName>(kind: K, params: ReportQuery) {
  const { data } = await api.get<ReportData[K] & PageTotals & { year: string | null }>(
    `/analytics/admin/${kind}/`, { params },
  )
  return { ...data, kind } as SchoolReport
}
