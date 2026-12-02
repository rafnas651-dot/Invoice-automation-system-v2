import apiClient from './client'
import type { User, AuthResponse, LoginForm, RegisterForm, AuthTokens } from '../types'

export async function login(data: LoginForm): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>('/api/auth/login', data)
  return response.data
}

export async function register(data: RegisterForm): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>('/api/auth/register', data)
  return response.data
}

export async function refreshToken(refresh_token: string): Promise<AuthTokens> {
  const response = await apiClient.post<AuthTokens>('/api/auth/refresh', { refresh_token })
  return response.data
}

export async function getMe(): Promise<User> {
  const response = await apiClient.get<User>('/api/auth/me')
  return response.data
}

export async function logout(): Promise<void> {
  await apiClient.post('/api/auth/logout').catch(() => {})
}
