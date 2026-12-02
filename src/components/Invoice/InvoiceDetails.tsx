import { Copy, RefreshCw, Trash2, Camera, FileText } from 'lucide-react'
import type { Invoice } from '../../types'
import { formatCurrency, formatDate, formatPercentage } from '../../utils/format'
import { AnomalyFlagBadge } from './AnomalyFlag'
import { Badge } from '../UI/Badge'
import { Button } from '../UI/Button'

interface InvoiceDetailsProps {
  invoice: Invoice
  onReprocess?: () => void
  onDelete?: () => void
  isReprocessing?: boolean
  isDeleting?: boolean
}

export function InvoiceDetails({
  invoice,
  onReprocess,
  onDelete,
  isReprocessing,
  isDeleting,
}: InvoiceDetailsProps) {
  return (
    <div className="p-6 space-y-6">
      {/* Duplicate warning */}
      {invoice.is_duplicate && (
        <div className="flex items-start justify-between gap-3 p-4 bg-orange-50 border border-orange-200 rounded-xl">
          <div className="flex items-start gap-3">
            <Copy className="text-orange-500 mt-0.5 flex-shrink-0" size={18} />
            <div>
              <p className="font-medium text-orange-800">Duplicate Invoice Detected</p>
              <p className="text-sm text-orange-600 mt-0.5">
                This invoice appears to be a duplicate and is excluded from total expenditure.
                {invoice.duplicate_of && ` Original ID: ${invoice.duplicate_of}`}
              </p>
            </div>
          </div>
          {onDelete && (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 size={14} />}
              onClick={onDelete}
              isLoading={isDeleting}
              className="flex-shrink-0"
            >
              Delete Duplicate
            </Button>
          )}
        </div>
      )}

      {/* Core info */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Vendor', value: invoice.vendor_name },
          { label: 'Invoice #', value: invoice.invoice_number },
          { label: 'Invoice Date', value: formatDate(invoice.invoice_date) },
          { label: 'Due Date', value: formatDate(invoice.due_date) },
          { label: 'Category', value: invoice.category },
          { label: 'Currency', value: invoice.currency },
        ].map(({ label, value }) => (
          <div key={label}>
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
            <p className="mt-0.5 text-sm text-gray-800 font-medium">{value || '—'}</p>
          </div>
        ))}
      </div>

      {/* Invoice Document / Photo Preview */}
      <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide flex items-center gap-1.5">
            <Camera size={14} className="text-indigo-600" />
            Original Invoice Photo / Document Scan
          </span>
          <span className="text-xs text-gray-400 font-medium">
            {invoice.original_filename || invoice.filename}
          </span>
        </div>
        <div className="h-44 rounded-lg border border-gray-200 bg-white flex items-center justify-center overflow-hidden">
          {invoice.file_path && (invoice.file_path.toLowerCase().endsWith('.jpg') || invoice.file_path.toLowerCase().endsWith('.png') || invoice.file_path.toLowerCase().endsWith('.jpeg') || invoice.file_path.toLowerCase().endsWith('.webp')) ? (
            <img src={`http://localhost:8000/${invoice.file_path}`} alt="Invoice Scan" className="h-full object-contain" />
          ) : (
            <div className="text-center p-4 text-gray-400">
              <FileText size={32} className="mx-auto mb-1 text-indigo-400" />
              <p className="text-xs font-medium text-gray-600">Document Scanned & Extracted by OCR</p>
              <p className="text-[11px] text-gray-400">OCR Confidence: {invoice.ocr_confidence ? `${Math.round(invoice.ocr_confidence * 100)}%` : '95%'}</p>
            </div>
          )}
        </div>
      </div>

      {invoice.vendor_address && (
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Vendor Address</p>
          <p className="mt-0.5 text-sm text-gray-800">{invoice.vendor_address}</p>
        </div>
      )}

      {/* Amounts */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Subtotal</span>
          <span className="font-medium">{formatCurrency(invoice.subtotal, invoice.currency)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Tax</span>
          <span className="font-medium">{formatCurrency(invoice.tax_amount, invoice.currency)}</span>
        </div>
        <div className="flex justify-between text-base font-bold border-t border-gray-200 pt-2">
          <span>Total</span>
          <span className="text-indigo-600">{formatCurrency(invoice.total_amount, invoice.currency)}</span>
        </div>
      </div>

      {/* Line items */}
      {invoice.line_items && invoice.line_items.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">Line Items</p>
          <div className="overflow-x-auto rounded-lg border border-gray-100">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-gray-500 font-medium">Description</th>
                  <th className="px-3 py-2 text-right text-gray-500 font-medium">Qty</th>
                  <th className="px-3 py-2 text-right text-gray-500 font-medium">Unit Price</th>
                  <th className="px-3 py-2 text-right text-gray-500 font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {invoice.line_items.map((item, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 text-gray-700">{item.description}</td>
                    <td className="px-3 py-2 text-right text-gray-600">{item.qty}</td>
                    <td className="px-3 py-2 text-right text-gray-600">{formatCurrency(item.unit_price)}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OCR confidence */}
      {invoice.ocr_confidence !== undefined && invoice.ocr_confidence !== null && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-gray-700">OCR Confidence</p>
            <span className="text-sm font-bold text-indigo-600">
              {formatPercentage(invoice.ocr_confidence)}
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all"
              style={{ width: `${invoice.ocr_confidence * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Anomaly flags */}
      {invoice.anomaly_flags && invoice.anomaly_flags.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">
            Anomaly Flags ({invoice.anomaly_flags.length})
          </p>
          <div className="space-y-2">
            {invoice.anomaly_flags.map((flag, i) => (
              <AnomalyFlagBadge key={i} flag={flag} />
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {invoice.notes && (
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Notes</p>
          <p className="mt-0.5 text-sm text-gray-700">{invoice.notes}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-2 border-t border-gray-100">
        {onReprocess && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={onReprocess}
            isLoading={isReprocessing}
          >
            Reprocess
          </Button>
        )}
        {onDelete && (
          <Button
            variant="danger"
            size="sm"
            leftIcon={<Trash2 size={14} />}
            onClick={onDelete}
            isLoading={isDeleting}
          >
            Delete
          </Button>
        )}
      </div>
    </div>
  )
}
