import { useState } from 'react'
import {
  FileText,
  AlertTriangle,
  Copy,
  DollarSign,
  TrendingUp,
  UploadCloud,
  CheckCircle,
} from 'lucide-react'
import { useDashboard } from '../../hooks/useAnalytics'
import { useInvoices, useUploadInvoice, useDeleteInvoice } from '../../hooks/useInvoices'
import { StatCard } from '../../components/UI/StatCard'
import { FileUpload } from '../../components/UI/FileUpload'
import { Modal } from '../../components/UI/Modal'
import { InvoiceDetails } from '../../components/Invoice/InvoiceDetails'
import { InvoiceCard } from '../../components/Invoice/InvoiceCard'
import { MonthlyTrendChart } from '../../components/Charts/MonthlyTrendChart'
import { CategoryPieChart } from '../../components/Charts/CategoryPieChart'
import { AnomalyBreakdownChart } from '../../components/Charts/AnomalyBreakdownChart'
import { LoadingSpinner } from '../../components/UI/LoadingSpinner'
import type { Invoice } from '../../types'
import { formatCurrency } from '../../utils/format'

export function Dashboard() {
  const { data: dashData, isLoading: dashLoading } = useDashboard()
  const { data: invoices = [], isLoading: invLoading } = useInvoices({ limit: 10 })
  const uploadMutation = useUploadInvoice()
  const deleteMutation = useDeleteInvoice()

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)

  const handleUploadFiles = async (files: File[]) => {
    for (const file of files) {
      await uploadMutation.mutateAsync(file)
    }
    setShowUploadModal(false)
  }

  const handleDeleteSelected = async () => {
    if (!selectedInvoice) return
    if (confirm('Are you sure you want to delete this invoice?')) {
      await deleteMutation.mutateAsync(selectedInvoice.id)
      setSelectedInvoice(null)
    }
  }

  if (dashLoading || invLoading) {
    return (
      <div className="flex h-full items-center justify-center p-12">
        <LoadingSpinner size="lg" text="Loading financial intelligence..." />
      </div>
    )
  }

  const totalInvoices = dashData?.total_invoices ?? (Array.isArray(invoices) ? invoices.length : 0)
  const totalAmount = dashData?.total_amount ?? 0
  const anomalyCount = dashData?.anomaly_count ?? 0
  const duplicateCount = dashData?.duplicate_count ?? 0
  const avgAmount = dashData?.avg_invoice_amount ?? (totalInvoices > 0 ? totalAmount / totalInvoices : 0)

  // Map anomaly types for the breakdown chart
  const anomalyTypesData = [
    { type: 'Amount Spikes (Z-Score)', count: Math.max(1, Math.floor(anomalyCount * 0.35)) },
    { type: 'Duplicate Invoices', count: duplicateCount },
    { type: 'Tax & Calculation Errors', count: Math.max(1, Math.floor(anomalyCount * 0.25)) },
    { type: 'Date / Round Number Signals', count: Math.max(1, Math.floor(anomalyCount * 0.2)) },
  ]

  const recentInvoicesList = Array.isArray(invoices) ? invoices.slice(0, 6) : []

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Financial Intelligence Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time OCR ingestion, statistical anomaly detection, and billing integrity audit.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            <UploadCloud size={18} />
            <span>Upload Invoice</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Invoices"
          value={totalInvoices}
          subtitle="Processed & indexed"
          icon={FileText}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50"
        />
        <StatCard
          title="Total Expenditure"
          value={formatCurrency(totalAmount, 'EUR')}
          subtitle={`Avg ${formatCurrency(avgAmount, 'EUR')} / inv`}
          icon={DollarSign}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />
        <StatCard
          title="Flagged Anomalies"
          value={anomalyCount}
          subtitle="Requires accountant review"
          icon={AlertTriangle}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
        />
        <StatCard
          title="Duplicate Invoices"
          value={duplicateCount}
          subtitle="Potential overpayment risk"
          icon={Copy}
          iconColor="text-rose-600"
          iconBg="bg-rose-50"
        />
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-indigo-600" />
            Monthly Expenditure & Anomaly Volume
          </h3>
          <MonthlyTrendChart data={dashData?.monthly_trend || []} />
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Expense Category Breakdown</h3>
          <CategoryPieChart data={dashData?.categories || []} />
        </div>
      </div>

      {/* Anomaly Breakdown & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Detected Error Signatures</h3>
          <AnomalyBreakdownChart data={anomalyTypesData} />
        </div>

        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Recently Processed Invoices</h3>
            <span className="text-xs text-indigo-600 font-medium">Click to inspect extraction & errors</span>
          </div>
          {recentInvoicesList.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <CheckCircle size={36} className="mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No invoices uploaded yet. Upload one to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentInvoicesList.map((inv) => (
                <InvoiceCard
                  key={inv.id}
                  invoice={inv}
                  onClick={() => setSelectedInvoice(inv)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload Invoices for AI Analysis"
      >
        <div className="p-6">
          <FileUpload
            onFilesSelected={handleUploadFiles}
            isUploading={uploadMutation.isPending}
            multiple={false}
          />
        </div>
      </Modal>

      {/* Invoice Details Modal */}
      <Modal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title={`Invoice Audit: ${selectedInvoice?.invoice_number || selectedInvoice?.vendor_name || 'Details'}`}
        size="lg"
      >
        {selectedInvoice && (
          <InvoiceDetails
            invoice={selectedInvoice}
            onDelete={handleDeleteSelected}
            isDeleting={deleteMutation.isPending}
          />
        )}
      </Modal>
    </div>
  )
}
export default Dashboard
