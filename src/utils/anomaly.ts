import type { AnomalyFlag } from '../types'

export type Severity = 'low' | 'medium' | 'high'

export function getSeverityColor(severity: Severity): string {
  switch (severity) {
    case 'high':
      return 'text-red-700 bg-red-100 border-red-200'
    case 'medium':
      return 'text-orange-700 bg-orange-100 border-orange-200'
    case 'low':
      return 'text-yellow-700 bg-yellow-100 border-yellow-200'
    default:
      return 'text-gray-700 bg-gray-100 border-gray-200'
  }
}

export function getSeverityDotColor(severity: Severity): string {
  switch (severity) {
    case 'high':
      return 'bg-red-500'
    case 'medium':
      return 'bg-orange-500'
    case 'low':
      return 'bg-yellow-500'
    default:
      return 'bg-gray-500'
  }
}

export function getSeverityLabel(severity: Severity): string {
  switch (severity) {
    case 'high':
      return 'High Risk'
    case 'medium':
      return 'Medium Risk'
    case 'low':
      return 'Low Risk'
    default:
      return 'Unknown'
  }
}

export function getHighestSeverity(flags: AnomalyFlag[]): Severity | null {
  if (!flags || flags.length === 0) return null
  if (flags.some((f) => f.severity === 'high')) return 'high'
  if (flags.some((f) => f.severity === 'medium')) return 'medium'
  return 'low'
}

export function getAnomalyTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    duplicate_invoice: 'Duplicate Invoice',
    amount_mismatch: 'Amount Mismatch',
    unusual_vendor: 'Unusual Vendor',
    round_number: 'Round Number',
    duplicate_amount: 'Duplicate Amount',
    unusual_category: 'Unusual Category',
    missing_fields: 'Missing Fields',
    out_of_range: 'Out of Range',
    frequency_anomaly: 'Frequency Anomaly',
  }
  return labels[type] || type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
