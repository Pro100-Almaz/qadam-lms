import api from './client'

interface DirectoryPerson {
  user_id: number
  full_name: string
}

export interface ParentRecord extends DirectoryPerson {
  phone_number: string | null
  email: string
  last_seen_at: string | null
  children: DirectoryPerson[]
}

export async function getParents(params: { search: string; class_group?: string; page: number; page_size: number }) {
  const { data } = await api.get<{ count: number; results: ParentRecord[] }>('/parents/', { params })
  return data
}

export async function getParent(id: string) {
  const { data } = await api.get<ParentRecord>(`/parents/${id}/`)
  return data
}
