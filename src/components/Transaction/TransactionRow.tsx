import clsx from 'clsx'
import type { Transaction } from '../../types'
import { formatCurrency, formatDate } from '../../utils/format'
import { Badge } from '../UI/Badge'
import { AnomalyFlagBadge } from '../Invoice/AnomalyFlag'

interface TransactionRowProps {
  transaction: Transaction
  isSelected?: boolean
  onSelect?: (id: string, checked: boolean) => void
  onClick?: () => void
}

export function TransactionRow({ transaction, isSelected, onSelect, onClick }: TransactionRowProps) {
  return (
    <tr
      className={clsx(
        'hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0',
        transaction.is_anomalous && 'bg-red-50/30',
        onClick && 'cursor-pointer',
      )}
      onClick={onClick}
    >
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        {onSelect && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(transaction.id, e.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
        )}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">
        {formatDate(transaction.date)}
      </td>
      <td className="px-4 py-3">
        <div>
          <p className="text-sm font-medium text-gray-800">{transaction.description}</p>
          {transaction.merchant && (
            <p className="text-xs text-gray-400">{transaction.merchant}</p>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-sm font-semibold text-gray-900 whitespace-nowrap">
        {formatCurrency(transaction.amount)}
      </td>
      <td className="px-4 py-3">
        {transaction.category ? (
          <Badge variant="info">{transaction.category}</Badge>
        ) : (
          <span className="text-gray-300 text-xs">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-xs text-gray-500">
        {transaction.payment_method || '—'}
      </td>
      <td className="px-4 py-3">
        {transaction.is_anomalous && transaction.anomaly_flags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {transaction.anomaly_flags.slice(0, 2).map((flag, i) => (
              <AnomalyFlagBadge key={i} flag={flag} compact />
            ))}
            {transaction.anomaly_flags.length > 2 && (
              <Badge variant="error">+{transaction.anomaly_flags.length - 2}</Badge>
            )}
          </div>
        ) : (
          <Badge variant="success">Clean</Badge>
        )}
      </td>
    </tr>
  )
}
