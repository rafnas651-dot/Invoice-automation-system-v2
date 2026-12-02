import { useState } from 'react'
import { Search, Filter, X } from 'lucide-react'
import { Button } from '../UI/Button'

interface TransactionFiltersProps {
  onFilterChange: (filters: {
    dateFrom?: string
    dateTo?: string
    category?: string
    minAmount?: number
    maxAmount?: number
    isAnomalous?: boolean
    search?: string
  }) => void
}

const CATEGORIES = [
  'Office Supplies', 'Software', 'Travel', 'Marketing', 'Utilities',
  'Professional Services', 'Hardware', 'Food & Dining', 'Other',
]

export function TransactionFilters({ onFilterChange }: TransactionFiltersProps) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [category, setCategory] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [isAnomalous, setIsAnomalous] = useState(false)
  const [search, setSearch] = useState('')

  const apply = () => {
    onFilterChange({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      category: category || undefined,
      minAmount: minAmount ? parseFloat(minAmount) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
      isAnomalous: isAnomalous || undefined,
      search: search || undefined,
    })
  }

  const reset = () => {
    setDateFrom(''); setDateTo(''); setCategory('')
    setMinAmount(''); setMaxAmount(''); setIsAnomalous(false); setSearch('')
    onFilterChange({})
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
        <Filter size={14} />
        Filters
      </div>

      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input-field pl-9"
          placeholder="Search transactions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Date Range</label>
        <div className="space-y-2">
          <input type="date" className="input-field" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <input type="date" className="input-field" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Category</label>
        <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Amount Range</label>
        <div className="flex gap-2">
          <input
            type="number"
            className="input-field"
            placeholder="Min"
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
          />
          <input
            type="number"
            className="input-field"
            placeholder="Max"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={isAnomalous}
          onChange={(e) => setIsAnomalous(e.target.checked)}
          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span className="text-sm text-gray-700">Anomalous only</span>
      </label>

      <div className="flex gap-2">
        <Button variant="primary" size="sm" className="flex-1" onClick={apply}>Apply</Button>
        <Button variant="ghost" size="sm" onClick={reset}>
          <X size={14} />
        </Button>
      </div>
    </div>
  )
}
