import { useState } from 'react'
import {
  ArrowLeftRight,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  CreditCard,
  Trash2,
} from 'lucide-react'
import {
  useTransactions,
  useCreateTransaction,
  useDeleteTransaction,
  useAnalyzeTransactions,
} from '../../hooks/useTransactions'
import { Modal } from '../../components/UI/Modal'
import { Badge } from '../../components/UI/Badge'
import { LoadingSpinner } from '../../components/UI/LoadingSpinner'
import type { Transaction, CreateTransactionForm } from '../../types'
import { formatCurrency, formatDate } from '../../utils/format'

export function TransactionsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [onlyAnomalies, setOnlyAnomalies] = useState(false)
  const [filterType, setFilterType] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)

  const [form, setForm] = useState<CreateTransactionForm>({
    date: new Date().toISOString().slice(0, 10),
    description: '',
    amount: 0,
    category: 'Software',
    merchant: '',
    payment_method: 'card',
  })

  const { data: rawTxns = [], isLoading } = useTransactions()
  const createMutation = useCreateTransaction()
  const deleteMutation = useDeleteTransaction()
  const analyzeMutation = useAnalyzeTransactions()

  const transactions = Array.isArray(rawTxns) ? rawTxns : []

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      !searchTerm ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.merchant && t.merchant.toLowerCase().includes(searchTerm.toLowerCase()))

    if (!matchesSearch) return false

    if (onlyAnomalies && !t.is_anomalous) return false

    if (filterType === 'amount') {
      return (t.anomaly_flags || []).some((f) => f.type === 'amount_anomaly')
    }
    if (filterType === 'weekend') {
      return (t.anomaly_flags || []).some((f) => f.type === 'weekend_transaction')
    }
    if (filterType === 'round') {
      return (t.anomaly_flags || []).some((f) => f.type === 'round_amount')
    }
    if (filterType === 'merchant') {
      return (t.anomaly_flags || []).some((f) => f.type === 'new_merchant')
    }

    return true
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.amount <= 0 || !form.description) return
    await createMutation.mutateAsync(form)
    setShowAddModal(false)
    setForm({
      date: new Date().toISOString().slice(0, 10),
      description: '',
      amount: 0,
      category: 'Software',
      merchant: '',
      payment_method: 'card',
    })
  }

  const handleReanalyzeAll = async () => {
    const ids = transactions.map((t) => t.id)
    if (ids.length > 0) {
      await analyzeMutation.mutateAsync(ids)
    }
  }

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Transaction Ledger & Fraud Watch</h1>
          <p className="text-sm text-gray-500 mt-1">
            Automated Z-score outlier flagging, weekend activity alerts, and vendor pattern recognition.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleReanalyzeAll}
            disabled={analyzeMutation.isPending || transactions.length === 0}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm rounded-xl shadow-sm transition-colors disabled:opacity-50"
          >
            <RefreshCw size={16} className={analyzeMutation.isPending ? 'animate-spin' : ''} />
            <span>Re-Analyze All</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            <Plus size={18} />
            <span>Record Transaction</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="relative flex-1 w-full md:max-w-md">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search description or merchant..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'anomalous', label: 'Anomalies Only', toggleOnly: true },
            { id: 'amount', label: 'Amount Spikes' },
            { id: 'weekend', label: 'Weekend' },
            { id: 'round', label: 'Round Numbers' },
            { id: 'merchant', label: 'New Merchants' },
          ].map((item) => {
            const isActive = item.toggleOnly
              ? onlyAnomalies
              : !onlyAnomalies && filterType === item.id

            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.toggleOnly) {
                    setOnlyAnomalies(!onlyAnomalies)
                  } else {
                    setOnlyAnomalies(false)
                    setFilterType(item.id)
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Transactions Table */}
      {isLoading ? (
        <div className="py-16 flex justify-center">
          <LoadingSpinner size="lg" text="Auditing transaction patterns..." />
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <ArrowLeftRight size={42} className="mx-auto text-gray-300 mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No transactions match current filters</h3>
          <p className="text-sm text-gray-500 mt-1">Try resetting the filter toggles or add a new record.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="py-3.5 px-4">Description & Merchant</th>
                  <th className="py-3.5 px-4">Date & Category</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Anomaly Signatures</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTransactions.map((txn) => {
                  const flags = txn.anomaly_flags || []
                  return (
                    <tr key={txn.id} className="hover:bg-indigo-50/40 transition-colors">
                      <td className="py-4 px-4">
                        <p className="font-semibold text-gray-900">{txn.description}</p>
                        {txn.merchant && (
                          <p className="text-xs text-gray-400 mt-0.5">Merchant: {txn.merchant}</p>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-gray-900 font-medium">{formatDate(txn.date)}</p>
                        <span className="inline-block mt-0.5 text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md font-medium">
                          {txn.category || 'General'}
                        </span>
                      </td>

                      <td className="py-4 px-4 capitalize text-gray-600 font-medium">
                        {txn.payment_method || 'card'}
                      </td>

                      <td className="py-4 px-4 font-semibold text-gray-900">
                        {formatCurrency(txn.amount, 'USD')}
                      </td>

                      <td className="py-4 px-4">
                        {flags.length === 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <CheckCircle2 size={14} /> Normal
                          </span>
                        ) : (
                          <div className="space-y-1">
                            {flags.map((f, i) => (
                              <div key={i} className="flex items-center gap-1.5">
                                <Badge
                                  variant={f.severity === 'high' ? 'danger' : 'warning'}
                                  size="sm"
                                >
                                  {f.type.replace(/_/g, ' ')}
                                </Badge>
                                <span className="text-xs text-gray-500 truncate max-w-xs" title={f.description}>
                                  {f.description}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => deleteMutation.mutate(txn.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete transaction"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Record New Transaction"
      >
        <form onSubmit={handleCreate} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
              Description *
            </label>
            <input
              type="text"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g., Annual AWS Cloud Hosting"
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Amount (USD) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={form.amount || ''}
                onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Date *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Merchant / Payee
              </label>
              <input
                type="text"
                value={form.merchant}
                onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                placeholder="e.g., Amazon Web Services"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {['Software', 'Cloud Services', 'Office Supplies', 'Shipping', 'Travel', 'Utilities', 'Professional Services'].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
              Payment Method
            </label>
            <select
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="card">Corporate Card</option>
              <option value="bank">Bank Transfer</option>
              <option value="cash">Petty Cash</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {createMutation.isPending ? 'Saving & Auditing...' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
export default TransactionsPage
