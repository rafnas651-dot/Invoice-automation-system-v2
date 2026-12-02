import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getAnomalousTransactions,
  analyzeTransactions,
} from '../api/transactions'
import type { TransactionFilters } from '../api/transactions'
import type { CreateTransactionForm } from '../types'
import toast from 'react-hot-toast'

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => getTransactions(filters),
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => getTransaction(id),
    enabled: !!id,
  })
}

export function useAnomalousTransactions() {
  return useQuery({
    queryKey: ['transactions', 'anomalies'],
    queryFn: getAnomalousTransactions,
  })
}

export function useCreateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransactionForm) => createTransaction(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      toast.success('Transaction created.')
    },
    onError: () => {
      toast.error('Failed to create transaction.')
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateTransactionForm> }) =>
      updateTransaction(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      toast.success('Transaction updated.')
    },
    onError: () => {
      toast.error('Failed to update transaction.')
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      toast.success('Transaction deleted.')
    },
    onError: () => {
      toast.error('Failed to delete transaction.')
    },
  })
}

export function useAnalyzeTransactions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => analyzeTransactions(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      toast.success('Transactions analyzed for anomalies.')
    },
    onError: () => {
      toast.error('Failed to analyze transactions.')
    },
  })
}
