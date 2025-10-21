/*
  # Enhanced Features Migration
  
  ## Overview
  Adds new tables and columns for enhanced features including billing automation,
  collection scheduling, payment history, and late payment penalties.
  
  ## 1. New Tables
  
  ### billing_config
  - `id` (uuid, primary key) - Configuration identifier
  - `auto_generate_enabled` (boolean) - Enable automatic bill generation
  - `generation_day` (integer) - Day of month to generate bills (1-28)
  - `reminder_days_before` (integer) - Days before due date to send reminder
  - `due_days_after_generation` (integer) - Days after generation until due
  - `late_payment_penalty_enabled` (boolean) - Enable late payment penalties
  - `penalty_percentage` (numeric) - Penalty percentage
  - `penalty_flat_amount` (numeric) - Flat penalty amount
  - `auto_deactivate_enabled` (boolean) - Auto-deactivate non-paying clients
  - `auto_deactivate_after_days` (integer) - Days overdue before deactivation
  - `created_at` (timestamptz) - Configuration creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### collection_schedules
  - `id` (uuid, primary key) - Schedule identifier
  - `subscription_id` (uuid, foreign key) - Reference to subscription
  - `scheduled_date` (date) - Scheduled collection date
  - `collection_status` (text) - Status: scheduled/completed/missed
  - `completed_date` (date) - Actual collection date
  - `notes` (text) - Collection notes
  - `route_name` (text) - Collection route name
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### payment_history
  - `id` (uuid, primary key) - Payment record identifier
  - `bill_id` (uuid, foreign key) - Reference to bill
  - `subscription_id` (uuid, foreign key) - Reference to subscription
  - `amount_paid` (numeric) - Amount paid
  - `penalty_amount` (numeric) - Late penalty amount if applicable
  - `total_amount` (numeric) - Total amount including penalties
  - `payment_date` (date) - Payment date
  - `payment_method` (text) - Payment method
  - `transaction_reference` (text) - Transaction reference number
  - `notes` (text) - Payment notes
  - `created_at` (timestamptz) - Record creation timestamp
  
  ## 2. Table Modifications
  
  ### bills table
  - Add `due_date` column
  - Add `penalty_amount` column
  - Add `total_amount` column (amount + penalty)
  - Add `is_overdue` column
  
  ## 3. Security
  - Row Level Security enabled on all new tables
  - Public access policies for application functionality
  - Indexes for optimized queries
  
  ## 4. Important Notes
  - All new tables use UUID primary keys
  - Proper foreign key constraints
  - Default values for configuration
*/

-- Create billing_config table
CREATE TABLE IF NOT EXISTS billing_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auto_generate_enabled boolean DEFAULT false,
  generation_day integer DEFAULT 1 CHECK (generation_day >= 1 AND generation_day <= 28),
  reminder_days_before integer DEFAULT 7,
  due_days_after_generation integer DEFAULT 15,
  late_payment_penalty_enabled boolean DEFAULT false,
  penalty_percentage numeric(5, 2) DEFAULT 5.00,
  penalty_flat_amount numeric(10, 2) DEFAULT 0,
  auto_deactivate_enabled boolean DEFAULT false,
  auto_deactivate_after_days integer DEFAULT 90,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create collection_schedules table
CREATE TABLE IF NOT EXISTS collection_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL,
  collection_status text DEFAULT 'scheduled' CHECK (collection_status IN ('scheduled', 'completed', 'missed')),
  completed_date date,
  notes text,
  route_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create payment_history table
CREATE TABLE IF NOT EXISTS payment_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  amount_paid numeric(10, 2) NOT NULL,
  penalty_amount numeric(10, 2) DEFAULT 0,
  total_amount numeric(10, 2) NOT NULL,
  payment_date date NOT NULL,
  payment_method text,
  transaction_reference text,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Add new columns to bills table if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bills' AND column_name = 'due_date'
  ) THEN
    ALTER TABLE bills ADD COLUMN due_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bills' AND column_name = 'penalty_amount'
  ) THEN
    ALTER TABLE bills ADD COLUMN penalty_amount numeric(10, 2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bills' AND column_name = 'total_amount'
  ) THEN
    ALTER TABLE bills ADD COLUMN total_amount numeric(10, 2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bills' AND column_name = 'is_overdue'
  ) THEN
    ALTER TABLE bills ADD COLUMN is_overdue boolean DEFAULT false;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_collection_schedules_subscription ON collection_schedules(subscription_id);
CREATE INDEX IF NOT EXISTS idx_collection_schedules_date ON collection_schedules(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_collection_schedules_status ON collection_schedules(collection_status);
CREATE INDEX IF NOT EXISTS idx_payment_history_bill ON payment_history(bill_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_subscription ON payment_history(subscription_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_date ON payment_history(payment_date);
CREATE INDEX IF NOT EXISTS idx_bills_due_date ON bills(due_date);
CREATE INDEX IF NOT EXISTS idx_bills_overdue ON bills(is_overdue);

-- Enable Row Level Security
ALTER TABLE billing_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow public access to billing_config" ON billing_config FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to collection_schedules" ON collection_schedules FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to payment_history" ON payment_history FOR ALL TO public USING (true) WITH CHECK (true);

-- Insert default billing configuration
INSERT INTO billing_config (
  auto_generate_enabled,
  generation_day,
  reminder_days_before,
  due_days_after_generation,
  late_payment_penalty_enabled,
  penalty_percentage,
  penalty_flat_amount,
  auto_deactivate_enabled,
  auto_deactivate_after_days
)
VALUES (false, 1, 7, 15, false, 5.00, 0, false, 90)
ON CONFLICT DO NOTHING;