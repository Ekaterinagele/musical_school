export interface User {
  id: number
  username: string
  role: string
  firstname: string
  lastname: string
  middlename: string | null
}

export interface LoginResponse {
  access_token: string
}

export interface RegisterData {
  username: string
  password: string
  firstname: string
  lastname: string
  middlename?: string
}

export interface UserShort {
  id: number
  firstname: string
  lastname: string
  middlename: string | null
}

export interface Teacher {
  id: number
  user_id: number | null
  subject: string
  years: number
  user?: UserShort | null
}

export interface Student {
  id: number
  user_id: number | null
  birth: string | null
  phone: string | null
  user?: UserShort | null
}

export interface Instrument {
  id: number
  name: string
  type: string
  number: string
  status: string
  description: string | null
  url_image: string | null
}

export interface InstrumentPage {
  items: Instrument[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface Lesson {
  id: number
  teacher_id: number
  student_id: number
  instrument_id: number | null
  time: string
  duration: number
  teacher?: Teacher | null
  student?: Student | null
  instrument?: Instrument | null
}
export interface Rental {
  id: number
  student_id: number
  instrument_id: number
  taken: string
  returned: string | null
  student?: Student | null
  instrument?: Instrument | null
}