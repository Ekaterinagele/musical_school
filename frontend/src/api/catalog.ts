import http from './http'
import type { Instrument, InstrumentPage, Lesson, Teacher } from '@/types/api'

export async function getInstruments(
  params: Record<string, unknown> = {},
): Promise<InstrumentPage> {
  const response = await http.get<InstrumentPage>('/instruments', { params })
  return response.data
}

export async function getInstrument(id: number): Promise<Instrument> {
  const response = await http.get<Instrument>(`/instruments/${id}`)
  return response.data
}

export async function getLessons(): Promise<Lesson[]> {
  const response = await http.get<Lesson[]>('/lessons')
  return response.data
}

export async function getTeachers(): Promise<Teacher[]> {
  const response = await http.get<Teacher[]>('/teachers')
  return response.data
}