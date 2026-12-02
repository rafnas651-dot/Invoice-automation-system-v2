import { useQuery } from '@tanstack/react-query'
import { getDashboardData, getAnalytics } from '../api/analytics'

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: getDashboardData,
    staleTime: 1000 * 60 * 2, // 2 minutes
  })
}

export function useAnalytics(period?: string) {
  return useQuery({
    queryKey: ['analytics', period],
    queryFn: () => getAnalytics(period),
    staleTime: 1000 * 60 * 5,
  })
}
