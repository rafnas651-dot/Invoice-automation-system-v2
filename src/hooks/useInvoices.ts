import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getInvoices, getInvoice, uploadInvoice, deleteInvoice, reprocessInvoice, getDuplicates } from '../api/invoices'
import type { InvoiceFilters } from '../api/invoices'
import toast from 'react-hot-toast'

export function useInvoices(filters: InvoiceFilters = {}) {
  return useQuery({
    queryKey: ['invoices', filters],
    queryFn: () => getInvoices(filters),
  })
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: ['invoice', id],
    queryFn: () => getInvoice(id),
    enabled: !!id,
  })
}

export function useDuplicates() {
  return useQuery({
    queryKey: ['invoices', 'duplicates'],
    queryFn: getDuplicates,
  })
}

export function useUploadInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => uploadInvoice(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('Invoice uploaded and processed successfully!')
    },
    onError: () => {
      toast.error('Failed to upload invoice. Please try again.')
    },
  })
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('Invoice deleted.')
    },
    onError: () => {
      toast.error('Failed to delete invoice.')
    },
  })
}

export function useReprocessInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => reprocessInvoice(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice', data.id] })
      toast.success('Invoice reprocessed successfully!')
    },
    onError: () => {
      toast.error('Failed to reprocess invoice.')
    },
  })
}
