import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { MonthlyTrendItem } from '../../types'
import { formatCurrency } from '../../utils/format'

interface MonthlyTrendChartProps {
  data: MonthlyTrendItem[]
  showAmount?: boolean
}

export function MonthlyTrendChart({ data, showAmount = true }: MonthlyTrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        No trend data available
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          yAxisId="invoices"
          orientation="left"
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
        />
        {showAmount && (
          <YAxis
            yAxisId="amount"
            orientation="right"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          />
        )}
        <Tooltip
          contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }}
          formatter={(value: number, name: string) => {
            if (name === 'amount') return [formatCurrency(value), 'Total Amount']
            if (name === 'anomalies') return [value, 'Anomalies']
            return [value, 'Invoices']
          }}
        />
        <Legend
          formatter={(value) => {
            const labels: Record<string, string> = {
              invoices: 'Invoices',
              amount: 'Total Amount',
              anomalies: 'Anomalies',
            }
            return <span className="text-xs text-gray-600">{labels[value] || value}</span>
          }}
        />
        <Line
          yAxisId="invoices"
          type="monotone"
          dataKey="invoices"
          stroke="#6366f1"
          strokeWidth={2}
          dot={{ r: 4, fill: '#6366f1' }}
          activeDot={{ r: 6 }}
        />
        {showAmount && (
          <Line
            yAxisId="amount"
            type="monotone"
            dataKey="amount"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ r: 4, fill: '#10b981' }}
            activeDot={{ r: 6 }}
          />
        )}
        <Line
          yAxisId="invoices"
          type="monotone"
          dataKey="anomalies"
          stroke="#ef4444"
          strokeWidth={2}
          strokeDasharray="4 4"
          dot={{ r: 3, fill: '#ef4444' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
