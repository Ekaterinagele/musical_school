import http from './http'
import type { LoginResponse, User } from '../types/api'

export interface RegisterData {
  username: string
  password: string
  firstname: string
  lastname: string
  middlename?: string
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await http.post<LoginResponse>('/auth/login', { username, password })
  return response.data
}

export async function register(data: RegisterData): Promise<User & { access_token?: string }> {
  const response = await http.post<User & { access_token?: string }>('/auth/register', data)
  return response.data
}

export async function getProfile(): Promise<User> {
  const response = await http.get<User>('/auth/profile')
  return response.data
}