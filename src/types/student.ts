import type { User } from './auth'
import type { ClassGroup } from './academic'
import type { SubjectOffering } from './subject'

export interface Student {
  last_seen_at?: string | null
  id: number
  user: User
  school_group: number
  academic_year: number
  medical_features: string
  current_class_group: ClassGroup | null
}

export interface StudentParent {
  id: number
  user_id: number
  full_name: string
  email: string | null
  phone_number: string | null
}

export interface PsychologicalState {
  id: number
  name: string
  score: number
  comment: string
  added_by: string
  time_added: string
}

export interface PsychologicalStateTemplate {
  id: number
  name: string
  comment: string
}

export interface SubjectQuarterGrade {
  /** Mark (2–5); null = not graded this quarter. */
  grade: number | null
  /** The class's mean mark for the subject; null/absent when there is none. */
  class_mean?: number | null
}

export interface StudentDetail extends Student {
  parents: StudentParent[]
  offerings: SubjectOffering[]
  /** Quarter ("1"–"4") → subject name → the student's mark and the class's mean. */
  subject_quarter_grades: Record<string, Record<string, SubjectQuarterGrade>>
  total_quarter_grades: Record<string, number>
  /** Subject name → average mark (2–5); 0 = not graded. */
  cumulative_subject_grades: Record<string, number>
  student_total_grade: number
  psychological_states: {
    current: PsychologicalState[]
    history: Record<string, PsychologicalState[]>
  }
}

export interface UpdateStudentRequest {
  email?: string
  first_name?: string
  last_name?: string
  phone_number?: string
  date_of_birth?: string
  address?: string
  school_group?: number
  academic_year?: number
  class_group?: number
  medical_features?: string
}

export interface CreatePsychologicalStateRequest {
  state_name: string
  score: number
  comment: string
}
