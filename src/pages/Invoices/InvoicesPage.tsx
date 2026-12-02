import { useState } from 'react'
import {
  FileText,
  Search,
  Filter,
  UploadCloud,
  CheckCircle2,
  Trash2,
  Eye,
  AlertOctagon,
} from 'lucide-react'
import { useInvoices, useDeleteInvoice, useUploadInvoice } from '../../hooks/useInvoices'
import { Modal } from '../../components/UI/Modal'
import { FileUpload } from '../../components/UI/FileUpload'
import { InvoiceDetails } from '../../components/Invoice/InvoiceDetails'
import { Badge } from '../../components/UI/Badge'
import { LoadingSpinner } from '../../components/UI/LoadingSpinner'
import type { Invoice } from '../../types'
import { formatCurrency, formatDate, formatPercentage } from '../../utils/format'

export function InvoicesPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)

  const { data: rawInvoices = [], isLoading } = useInvoices()
  const deleteMutation = useDeleteInvoice()
  const uploadMutation = useUploadInvoice()

  const invoices = Array.isArray(rawInvoices) ? rawInvoices : []

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      !searchTerm ||
      (inv.vendor_name && inv.vendor_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (inv.invoice_number && inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = !categoryFilter || inv.category === categoryFilter
    const matchesStatus =
      !statusFilter ||
      (statusFilter === 'duplicate' ? inv.is_duplicate : inv.status === statusFilter)
    return matchesSearch && matchesCategory && matchesStatus
  })

  const handleUploadFiles = async (files: File[]) => {
    for (const f of files) {
      await uploadMutation.mutateAsync(f)
    }
    setShowUploadModal(false)
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm('Are you sure you want to delete this invoice?')) {
      await deleteMutation.mutateAsync(id)
      if (selectedInvoice?.id === id) {
        setSelectedInvoice(null)
      }
    }
  }

  const categories = Array.from(new Set(invoices.map((i) => i.category).filter(Boolean)))

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Invoice Management & Auditing</h1>
          <p className="text-sm text-gray-500 mt-1">
            Review parsed document fields, inspect automated error flags, and manage invoice records.
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
        >
          <UploadCloud size={18} />
          <span>Ingest New Invoice</span>
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by vendor name or invoice number..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm">
            <Filter size={16} className="text-gray-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-gray-700 text-sm focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-gray-700 text-sm focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="processed">Processed</option>
              <option value="processing">Processing</option>
              <option value="duplicate">Duplicates Only</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices List / Table */}
      {isLoading ? (
        <div className="py-16 flex justify-center">
          <LoadingSpinner size="lg" text="Scanning invoices database..." />
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <FileText size={42} className="mx-auto text-gray-300 mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No invoices matched your query</h3>
          <p className="text-sm text-gray-500 mt-1">Try clearing filters or uploading a new invoice file.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="py-3.5 px-4">Invoice / Vendor</th>
                  <th className="py-3.5 px-4">Date & Category</th>
                  <th className="py-3.5 px-4">Total Amount</th>
                  <th className="py-3.5 px-4">Extraction Score</th>
                  <th className="py-3.5 px-4">Error Audit Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInvoices.map((inv) => {
                  const flags = inv.anomaly_flags || []
                  const hasDuplicates = inv.is_duplicate
                  const hasErrors = flags.length > 0 || hasDuplicates

                  return (
                    <tr
                      key={inv.id}
                      onClick={() => setSelectedInvoice(inv)}
                      className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg flex-shrink-0">
                            <FileText size={18} />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 truncate max-w-xs">
                              {inv.vendor_name || 'Unknown Vendor'}
                            </p>
                            <p className="text-xs text-gray-400">
                              {inv.invoice_number ? `#${inv.invoice_number}` : inv.filename}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-gray-900 font-medium">{formatDate(inv.invoice_date)}</p>
                        <span className="inline-block mt-0.5 text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md font-medium">
                          {inv.category || 'General'}
                        </span>
                      </td>

                      <td className="py-4 px-4 font-semibold text-gray-900">
                        {formatCurrency(inv.total_amount, inv.currency || 'USD')}
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-indigo-600 h-full rounded-full"
                              style={{ width: `${(inv.ocr_confidence || 0.8) * 100}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 font-medium">
                            {formatPercentage(inv.ocr_confidence || 0.8)}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {hasDuplicates && (
                            <Badge variant="danger" size="sm">
                              Duplicate
                            </Badge>
                          )}
                          {flags.slice(0, 2).map((f, i) => (
                            <Badge
                              key={i}
                              variant={f.severity === 'high' ? 'danger' : f.severity === 'medium' ? 'warning' : 'info'}
                              size="sm"
                            >
                              {f.type.replace(/_/g, ' ')}
                            </Badge>
                          ))}
                          {flags.length > 2 && (
                            <span className="text-xs text-gray-400">+{flags.length - 2} more</span>
                          )}
                          {!hasErrors && (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                              <CheckCircle2 size={14} /> Clean
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedInvoice(inv)
                            }}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Inspect details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={(e) => handleDelete(inv.id, e)}
                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title={hasDuplicates ? 'Delete duplicate invoice' : 'Delete invoice'}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload & Parse Invoice (PDF or Image)"
      >
        <div className="p-6">
          <FileUpload
            onFilesSelected={handleUploadFiles}
            isUploading={uploadMutation.isPending}
            multiple={false}
          />
        </div>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title={`Audit Inspector: ${selectedInvoice?.invoice_number || selectedInvoice?.vendor_name || 'Invoice'}`}
        size="lg"
      >
        {selectedInvoice && (
          <InvoiceDetails
            invoice={selectedInvoice}
            onDelete={async () => {
              if (confirm('Are you sure you want to delete this invoice?')) {
                await deleteMutation.mutateAsync(selectedInvoice.id)
                setSelectedInvoice(null)
              }
            }}
            isDeleting={deleteMutation.isPending}
          />
        )}
      </Modal>
    </div>
  )
}
export default InvoicesPage
