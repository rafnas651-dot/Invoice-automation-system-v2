import apiClient from './client'
import type { Transaction, CreateTransactionForm } from '../types'

export interface TransactionFilters {
  skip?: number
  limit?: number
  date_from?: string
  date_to?: string
  category?: string
  min_amount?: number
  max_amount?: number
  is_anomalous?: boolean
}

export async function getTransactions(filters: TransactionFilters = {}): Promise<Transaction[]> {
  const response = await apiClient.get<any>('/api/transactions/', { params: filters })
  if (Array.isArray(response.data)) {
    return response.data
  }
  if (response.data && Array.isArray(response.data.items)) {
    return response.data.items
  }
  return []
}

export async function getTransaction(id: string): Promise<Transaction> {
  const response = await apiClient.get<Transaction>(`/api/transactions/${id}`)
  return response.data
}

export async function createTransaction(data: CreateTransactionForm): Promise<Transaction> {
  const response = await apiClient.post<Transaction>('/api/transactions/', data)
  return response.data
}

export async function updateTransaction(id: string, data: Partial<CreateTransactionForm>): Promise<Transaction> {
  const response = await apiClient.put<Transaction>(`/api/transactions/${id}`, data)
  return response.data
}

export async function deleteTransaction(id: string): Promise<void> {
  await apiClient.delete(`/api/transactions/${id}`)
}

export async function getAnomalousTransactions(): Promise<Transaction[]> {
  const response = await apiClient.get<Transaction[]>('/api/transactions/anomalies')
  return response.data
}

export async function analyzeTransactions(ids: string[]): Promise<Transaction[]> {
  const response = await apiClient.post<Transaction[]>('/api/transactions/analyze', { ids })
  return response.data
}
