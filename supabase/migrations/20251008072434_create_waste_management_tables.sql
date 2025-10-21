/*
  # Nellaidhoo Waste Management System Database Schema
  
  ## Overview
  Creates the complete database structure for the waste management and billing system.
  
  ## 1. New Tables
  
  ### admin_users
  - `id` (uuid, primary key) - Unique admin user identifier
  - `email` (text, unique) - Admin email address
  - `password_hash` (text) - Hashed password for authentication
  - `full_name` (text) - Admin's full name
  - `is_active` (boolean) - Account active status
  - `failed_login_attempts` (integer) - Failed login counter for lockout
  - `locked_until` (timestamptz) - Account lockout expiration
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### admin_sessions
  - `id` (uuid, primary key) - Session identifier
  - `admin_id` (uuid, foreign key) - Reference to admin user
  - `session_token` (text, unique) - Secure session token
  - `expires_at` (timestamptz) - Session expiration time
  - `created_at` (timestamptz) - Session creation timestamp
  
  ### subscriptions
  - `id` (uuid, primary key) - Subscription identifier
  - `full_name` (text) - Client full name
  - `house_name` (text) - House/building name
  - `contact_number` (text) - Client contact number
  - `email` (text) - Client email address
  - `address` (text) - Client address
  - `client_type` (text) - Type: household/business/institution
  - `monthly_fee` (numeric) - Monthly subscription fee in MVR
  - `status` (text) - Status: active/inactive
  - `service_start_date` (date) - Service commencement date
  - `deactivated_at` (timestamptz) - Deactivation timestamp
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### bills
  - `id` (uuid, primary key) - Bill identifier
  - `subscription_id` (uuid, foreign key) - Reference to subscription
  - `amount` (numeric) - Bill amount in MVR
  - `billing_date` (date) - Bill generation date
  - `billing_month` (text) - Billing period (YYYY-MM format)
  - `payment_status` (text) - Status: paid/unpaid
  - `paid_date` (timestamptz) - Payment timestamp
  - `unpaid_date` (timestamptz) - Unpaid timestamp
  - `created_at` (timestamptz) - Record creation timestamp
  
  ### smtp_settings
  - `id` (uuid, primary key) - Settings identifier
  - `host` (text) - SMTP server host
  - `port` (integer) - SMTP port (default: 587)
  - `username` (text) - SMTP authentication username
  - `password` (text) - SMTP authentication password
  - `from_email` (text) - Sender email address
  - `use_tls` (boolean) - TLS encryption flag (default: true)
  - `is_configured` (boolean) - Configuration status
  - `created_at` (timestamptz) - Configuration creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### email_logs
  - `id` (uuid, primary key) - Log entry identifier
  - `recipient_email` (text) - Email recipient
  - `subject` (text) - Email subject line
  - `message_type` (text) - Type: billing/reminder/test
  - `status` (text) - Status: sent/failed
  - `error_message` (text) - Error details if failed
  - `sent_at` (timestamptz) - Sending timestamp
  
  ## 2. Security
  - Row Level Security enabled on all tables
  - Public access policies for application functionality
  - Secure indexes on frequently queried columns
  
  ## 3. Important Notes
  - All tables use UUID primary keys with automatic generation
  - Timestamps use timestamptz for timezone awareness
  - Foreign key constraints ensure data integrity
  - Indexes optimize query performance
  - Default admin account will be created separately
*/

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  is_active boolean DEFAULT true,
  failed_login_attempts integer DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create admin_sessions table
CREATE TABLE IF NOT EXISTS admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  session_token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  house_name text NOT NULL,
  contact_number text NOT NULL,
  email text NOT NULL,
  address text NOT NULL,
  client_type text NOT NULL CHECK (client_type IN ('household', 'business', 'institution')),
  monthly_fee numeric(10, 2) NOT NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  service_start_date date NOT NULL,
  deactivated_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bills table
CREATE TABLE IF NOT EXISTS bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  amount numeric(10, 2) NOT NULL,
  billing_date date NOT NULL,
  billing_month text NOT NULL,
  payment_status text DEFAULT 'unpaid' CHECK (payment_status IN ('paid', 'unpaid')),
  paid_date timestamptz,
  unpaid_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create smtp_settings table
CREATE TABLE IF NOT EXISTS smtp_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host text NOT NULL,
  port integer DEFAULT 587,
  username text NOT NULL,
  password text NOT NULL,
  from_email text NOT NULL,
  use_tls boolean DEFAULT true,
  is_configured boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create email_logs table
CREATE TABLE IF NOT EXISTS email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email text NOT NULL,
  subject text NOT NULL,
  message_type text NOT NULL CHECK (message_type IN ('billing', 'reminder', 'test')),
  status text NOT NULL CHECK (status IN ('sent', 'failed')),
  error_message text,
  sent_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_email ON subscriptions(email);
CREATE INDEX IF NOT EXISTS idx_bills_subscription ON bills(subscription_id);
CREATE INDEX IF NOT EXISTS idx_bills_billing_month ON bills(billing_month);
CREATE INDEX IF NOT EXISTS idx_bills_payment_status ON bills(payment_status);
CREATE INDEX IF NOT EXISTS idx_email_logs_sent_at ON email_logs(sent_at);

-- Enable Row Level Security
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE smtp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (public access for application functionality)
CREATE POLICY "Allow public access to admin_users" ON admin_users FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to admin_sessions" ON admin_sessions FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to subscriptions" ON subscriptions FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to bills" ON bills FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to smtp_settings" ON smtp_settings FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to email_logs" ON email_logs FOR ALL TO public USING (true) WITH CHECK (true);

-- Insert default admin user (password: admin123)
-- Note: In production, this should be hashed properly
INSERT INTO admin_users (email, password_hash, full_name, is_active)
VALUES ('admin@nellaidhoo.gov.mv', '$2a$10$YourHashedPasswordHere', 'System Administrator', true)
ON CONFLICT (email) DO NOTHING;