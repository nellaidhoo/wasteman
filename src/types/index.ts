export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminSession {
  id: string;
  admin_id: string;
  session_token: string;
  expires_at: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  full_name: string;
  house_name: string;
  contact_number: string;
  email: string;
  address: string;
  client_type: 'household' | 'business' | 'institution';
  monthly_fee: number;
  status: 'active' | 'inactive';
  service_start_date: string;
  deactivated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Bill {
  id: string;
  subscription_id: string;
  amount: number;
  billing_date: string;
  billing_month: string;
  payment_status: 'paid' | 'unpaid';
  paid_date: string | null;
  unpaid_date: string | null;
  due_date: string | null;
  penalty_amount: number;
  total_amount: number;
  is_overdue: boolean;
  created_at: string;
  subscription?: Subscription;
}

export interface SmtpSettings {
  id: string;
  host: string;
  port: number;
  username: string;
  password: string;
  from_email: string;
  use_tls: boolean;
  is_configured: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailLog {
  id: string;
  recipient_email: string;
  subject: string;
  message_type: 'billing' | 'reminder' | 'test';
  status: 'sent' | 'failed';
  error_message: string | null;
  sent_at: string;
}

export interface DashboardStats {
  totalSubscriptions: number;
  activeSubscriptions: number;
  inactiveSubscriptions: number;
  monthlyRevenue: number;
  pendingAmount: number;
  totalBillsThisMonth: number;
  paidBillsThisMonth: number;
}

export interface BillingConfig {
  id: string;
  auto_generate_enabled: boolean;
  generation_day: number;
  reminder_days_before: number;
  due_days_after_generation: number;
  late_payment_penalty_enabled: boolean;
  penalty_percentage: number;
  penalty_flat_amount: number;
  auto_deactivate_enabled: boolean;
  auto_deactivate_after_days: number;
  created_at: string;
  updated_at: string;
}

export interface CollectionSchedule {
  id: string;
  subscription_id: string;
  scheduled_date: string;
  collection_status: 'scheduled' | 'completed' | 'missed';
  completed_date: string | null;
  notes: string | null;
  route_name: string | null;
  created_at: string;
  updated_at: string;
  subscription?: Subscription;
}

export interface PaymentHistory {
  id: string;
  bill_id: string;
  subscription_id: string;
  amount_paid: number;
  penalty_amount: number;
  total_amount: number;
  payment_date: string;
  payment_method: string | null;
  transaction_reference: string | null;
  notes: string | null;
  created_at: string;
  bill?: Bill;
  subscription?: Subscription;
}
