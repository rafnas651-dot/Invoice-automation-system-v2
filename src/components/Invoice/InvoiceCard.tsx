import { FileText, Calendar, DollarSign, AlertTriangle, Copy } from 'lucide-react'
import clsx from 'clsx'
import type { Invoice } from '../../types'
import { formatCurrency, formatDate } from '../../utils/format'
import { getHighestSeverity } from '../../utils/anomaly'
import { Badge } from '../UI/Badge'

interface InvoiceCardProps {
  invoice: Invoice
  onClick?: () => void
}

const statusConfig: Record<Invoice['status'], { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'bg-gray-100 text-gray-600' },
  processing: { label: 'Processing', color: 'bg-blue-100 text-blue-600' },
  processed: { label: 'Processed', color: 'bg-green-100 text-green-700' },
  error: { label: 'Error', color: 'bg-red-100 text-red-600' },
}

export function InvoiceCard({ invoice, onClick }: InvoiceCardProps) {
  const status = statusConfig[invoice.status]
  const severity = getHighestSeverity(invoice.anomaly_flags)

  return (
    <div
      onClick={onClick}
      className={clsx(
        'bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow',
        onClick && 'cursor-pointer',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-indigo-50 rounded-lg flex-shrink-0">
            <FileText className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {invoice.vendor_name || invoice.filename}
            </p>
            {invoice.invoice_number && (
              <p className="text-xs text-gray-400"># {invoice.invoice_number}</p>
            )}
          </div>
        </div>
        <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0', status.color)}>
          {status.label}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="flex items-center gap-1.5 text-gray-500">
          <Calendar size={13} />
          <span>{formatDate(invoice.invoice_date)}</span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-700 font-medium">
          <DollarSign size={13} />
          <span>{formatCurrency(invoice.total_amount, invoice.currency)}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {invoice.category && (
          <Badge variant="info">{invoice.category}</Badge>
        )}
        {invoice.is_duplicate && (
          <Badge variant="warning">
            <Copy size={10} />
            Duplicate
          </Badge>
        )}
        {severity && (
          <Badge variant={severity}>
            <AlertTriangle size={10} />
            {invoice.anomaly_flags.length} Anomal{invoice.anomaly_flags.length === 1 ? 'y' : 'ies'}
          </Badge>
        )}
      </div>
    </div>
  )
}
