import apiClient from './client'
import type { DashboardData, AnalyticsData } from '../types'

export async function getDashboardData(): Promise<DashboardData> {
  const response = await apiClient.get<DashboardData>('/api/analytics/dashboard')
  return response.data
}

export async function getAnalytics(period?: string): Promise<AnalyticsData> {
  const response = await apiClient.get<AnalyticsData>('/api/analytics/', { params: { period } })
  return response.data
}
