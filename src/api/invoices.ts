import apiClient from './client'
import type { Invoice } from '../types'

export interface InvoiceFilters {
  skip?: number
  limit?: number
  status?: string
  category?: string
  date_from?: string
  date_to?: string
}

export async function uploadInvoice(file: File): Promise<Invoice> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await apiClient.post<Invoice>('/api/invoices/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function getInvoices(filters: InvoiceFilters = {}): Promise<Invoice[]> {
  const response = await apiClient.get<any>('/api/invoices/', { params: filters })
  if (Array.isArray(response.data)) {
    return response.data
  }
  if (response.data && Array.isArray(response.data.items)) {
    return response.data.items
  }
  return []
}

export async function getInvoice(id: string): Promise<Invoice> {
  const response = await apiClient.get<Invoice>(`/api/invoices/${id}`)
  return response.data
}

export async function getDuplicates(): Promise<any[]> {
  const response = await apiClient.get<any[]>('/api/invoices/duplicates')
  return response.data
}

export async function deleteInvoice(id: string): Promise<void> {
  await apiClient.delete(`/api/invoices/${id}`)
}

export async function reprocessInvoice(id: string): Promise<Invoice> {
  const response = await apiClient.post<Invoice>(`/api/invoices/${id}/reprocess`)
  return response.data
}
