import { useState, useEffect } from 'react'
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Building,
  Scale,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from 'recharts'
import { useAnalytics, useDashboard } from '../../hooks/useAnalytics'
import { getBenfordAnalysis } from '../../api/evaluation'
import { StatCard } from '../../components/UI/StatCard'
import { CategoryPieChart } from '../../components/Charts/CategoryPieChart'
import { LoadingSpinner } from '../../components/UI/LoadingSpinner'
import { formatCurrency } from '../../utils/format'

export function AnalyticsPage() {
  const { data: analyticsData, isLoading } = useAnalytics()
  const { data: dashData } = useDashboard()
  const [benfordData, setBenfordData] = useState<any>(null)
  const [loadingBenford, setLoadingBenford] = useState(true)

  useEffect(() => {
    async function fetchBenford() {
      try {
        const res = await getBenfordAnalysis()
        setBenfordData(res)
      } catch (e) {
        console.error('Failed to fetch Benford data', e)
      } finally {
        setLoadingBenford(false)
      }
    }
    fetchBenford()
  }, [])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-12">
        <LoadingSpinner size="lg" text="Aggregating financial intelligence..." />
      </div>
    )
  }

  const topVendors = dashData?.top_vendors || []
  const monthlyTrend = dashData?.monthly_trend || []
  const categories = dashData?.categories || []

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Financial & Forensic Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">
          Deep-dive insights into spending velocity, vendor exposure, and forensic Benford's Law distribution.
        </p>
      </div>

      {/* Forensic KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Overall Anomaly Frequency"
          value={
            dashData?.total_invoices
              ? `${Math.round(((dashData.anomaly_count || 0) / dashData.total_invoices) * 100)}%`
              : '0%'
          }
          subtitle="Proportion of flagged records"
          icon={AlertTriangle}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
        />
        <StatCard
          title="Benford Conformity Risk"
          value={benfordData?.risk_level || 'Evaluating'}
          subtitle={benfordData?.is_conforming ? 'Natural distribution detected' : 'Non-natural distribution'}
          icon={benfordData?.is_conforming ? ShieldCheck : ShieldAlert}
          iconColor={benfordData?.is_conforming ? 'text-emerald-600' : 'text-rose-600'}
          iconBg={benfordData?.is_conforming ? 'bg-emerald-50' : 'bg-rose-50'}
        />
        <StatCard
          title="Active Vendor Accounts"
          value={topVendors.length}
          subtitle="Tracked suppliers & merchants"
          icon={Building}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50"
        />
      </div>

      {/* Benford's Law Forensic Fraud Analysis Section */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <Scale size={18} className="text-indigo-600" />
              Benford's Law Forensic Distribution (First-Digit Analysis)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Natural financial records conform to logarithmic first-digit probabilities: P(d) = log10(1 + 1/d).
              Deviations indicate artificially manufactured or fabricated invoices.
            </p>
          </div>
          {benfordData && (
            <div className="text-right">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                Chi-Square: {benfordData.chi_square_statistic ?? 'N/A'} (N={benfordData.sample_size})
              </span>
            </div>
          )}
        </div>

        {loadingBenford ? (
          <div className="py-8 flex justify-center">
            <LoadingSpinner size="md" text="Running Benford digit extraction..." />
          </div>
        ) : !benfordData?.distribution || benfordData.distribution.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">
            Insufficient transactions recorded to conduct Benford's Law analysis (minimum 10 required).
          </p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={benfordData.distribution} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="digit" label={{ value: 'First Digit (1 - 9)', position: 'insideBottom', offset: -5 }} />
                <YAxis unit="%" />
                <Tooltip
                  formatter={(val: any, name: string) => [
                    `${val}%`,
                    name === 'actual_pct' ? 'Observed %' : 'Expected Benford %',
                  ]}
                />
                <Legend />
                <Bar dataKey="actual_pct" name="Observed %" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expected_pct" name="Benford Theoretical %" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Expenditure Velocity & Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-indigo-600" />
            Monthly Transaction Volume
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v: any) => formatCurrency(v, 'USD')} />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  name="Monthly Total"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Category Allocation</h3>
          <CategoryPieChart data={categories} />
        </div>
      </div>

      {/* Top Vendors Table */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Building size={18} className="text-indigo-600" />
          Supplier Concentration & Exposure
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <tr>
                <th className="py-3 px-4">Supplier / Vendor</th>
                <th className="py-3 px-4">Transaction Count</th>
                <th className="py-3 px-4">Total Billed</th>
                <th className="py-3 px-4">Portfolio Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {topVendors.map((v, i) => {
                const totalAll = topVendors.reduce((acc, curr) => acc + curr.total, 0)
                const share = totalAll > 0 ? Math.round((v.total / totalAll) * 100) : 0
                return (
                  <tr key={i} className="hover:bg-gray-50/60">
                    <td className="py-3 px-4 font-semibold text-gray-900">{v.vendor}</td>
                    <td className="py-3 px-4 text-gray-600">{v.count} invoices</td>
                    <td className="py-3 px-4 font-semibold text-gray-900">
                      {formatCurrency(v.total, 'USD')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${share}%` }} />
                        </div>
                        <span className="text-xs text-gray-500 font-medium">{share}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
export default AnalyticsPage
