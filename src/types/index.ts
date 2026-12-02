export interface User {
  id: string
  email: string
  full_name: string
  company_name?: string
  subscription_plan: 'free' | 'starter' | 'pro'
  created_at: string
}

export interface LineItem {
  description: string
  qty: number
  unit_price: number
  amount: number
}

export interface AnomalyFlag {
  type: string
  severity: 'low' | 'medium' | 'high'
  description: string
  confidence: number
}

export interface Invoice {
  id: string
  filename: string
  original_filename?: string
  status: 'pending' | 'processing' | 'processed' | 'error'
  invoice_number?: string
  vendor_name?: string
  vendor_address?: string
  invoice_date?: string
  due_date?: string
  subtotal?: number
  tax_amount?: number
  total_amount?: number
  currency: string
  line_items: LineItem[]
  ocr_confidence?: number
  is_duplicate: boolean
  duplicate_of?: string
  anomaly_flags: AnomalyFlag[]
  category?: string
  notes?: string
  created_at: string
  updated_at?: string
}

export interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  category?: string
  merchant?: string
  payment_method?: string
  is_anomalous: boolean
  anomaly_flags: AnomalyFlag[]
  invoice_id?: string
  created_at: string
}

export interface CategoryData {
  name: string
  value: number
  amount: number
}

export interface MonthlyTrendItem {
  month: string
  invoices: number
  amount: number
  anomalies: number
}

export interface VendorData {
  vendor: string
  total: number
  count: number
}

export interface DashboardData {
  total_invoices: number
  total_amount: number
  anomaly_count: number
  duplicate_count: number
  avg_invoice_amount: number
  categories: CategoryData[]
  monthly_trend: MonthlyTrendItem[]
  top_vendors: VendorData[]
  recent_anomalies: Invoice[]
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface AuthResponse {
  user: User
  tokens: AuthTokens
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  skip: number
  limit: number
}

export interface AnalyticsData {
  monthly_trend: MonthlyTrendItem[]
  category_breakdown: CategoryData[]
  anomaly_breakdown: { type: string; count: number }[]
  top_vendors: VendorData[]
  total_processed: number
  total_amount: number
  anomaly_rate: number
}

export interface CreateTransactionForm {
  date: string
  description: string
  amount: number
  category?: string
  merchant?: string
  payment_method?: string
}

export interface LoginForm {
  email: string
  password: string
}

export interface RegisterForm {
  email: string
  password: string
  full_name: string
  company_name?: string
}
