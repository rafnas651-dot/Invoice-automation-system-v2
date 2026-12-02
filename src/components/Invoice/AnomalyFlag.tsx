import { AlertTriangle, AlertCircle, Info } from 'lucide-react'
import clsx from 'clsx'
import type { AnomalyFlag } from '../../types'
import { getSeverityColor, getAnomalyTypeLabel } from '../../utils/anomaly'

interface AnomalyFlagProps {
  flag: AnomalyFlag
  compact?: boolean
}

const icons = {
  high: AlertTriangle,
  medium: AlertCircle,
  low: Info,
}

export function AnomalyFlagBadge({ flag, compact = false }: AnomalyFlagProps) {
  const Icon = icons[flag.severity]

  if (compact) {
    return (
      <span
        className={clsx(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
          getSeverityColor(flag.severity),
        )}
        title={flag.description}
      >
        <Icon size={10} />
        {getAnomalyTypeLabel(flag.type)}
      </span>
    )
  }

  return (
    <div className={clsx('flex gap-3 p-3 rounded-lg border', getSeverityColor(flag.severity))}>
      <Icon size={16} className="mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium">{getAnomalyTypeLabel(flag.type)}</p>
        <p className="text-xs opacity-80 mt-0.5">{flag.description}</p>
        <p className="text-xs opacity-60 mt-1">
          Confidence: {(flag.confidence * 100).toFixed(0)}%
        </p>
      </div>
    </div>
  )
}
