import { supabase } from '../lib/supabase';
import { Subscription } from '../types';
import Papa from 'papaparse';

export interface SubscriptionImportRow {
  customer_name: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  subscription_type: string;
  billing_amount: string | number;
  billing_cycle: string;
  is_active?: string;
}

export const exportSubscriptions = async (subscriptions: Subscription[]) => {
  const csvData = subscriptions.map((sub) => ({
    'Customer Name': sub.customer_name,
    'Email': sub.contact_email || '',
    'Phone': sub.contact_phone || '',
    'Address': sub.address || '',
    'Subscription Type': sub.subscription_type,
    'Billing Amount': sub.billing_amount,
    'Billing Cycle': sub.billing_cycle,
    'Status': sub.is_active ? 'Active' : 'Inactive',
    'Created Date': new Date(sub.created_at).toLocaleDateString(),
  }));

  const csv = Papa.unparse(csvData);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `subscriptions-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const importSubscriptions = (
  file: File
): Promise<SubscriptionImportRow[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as SubscriptionImportRow[];

        const validData = data.filter((row) => {
          return (
            row.customer_name &&
            row.subscription_type &&
            row.billing_amount &&
            row.billing_cycle
          );
        });

        if (validData.length === 0) {
          reject(new Error('No valid subscription records found in file'));
          return;
        }

        resolve(validData);
      },
      error: (error) => {
        reject(new Error(`Error parsing file: ${error.message}`));
      },
    });
  });
};

export const bulkInsertSubscriptions = async (
  subscriptions: SubscriptionImportRow[]
): Promise<{ success: number; failed: number; errors: string[] }> => {
  const errors: string[] = [];
  let successCount = 0;
  let failedCount = 0;

  for (const sub of subscriptions) {
    try {
      const billingAmount = parseFloat(String(sub.billing_amount));

      if (isNaN(billingAmount) || billingAmount < 0) {
        errors.push(
          `Invalid billing amount for ${sub.customer_name}: ${sub.billing_amount}`
        );
        failedCount++;
        continue;
      }

      const isActive = sub.is_active
        ? sub.is_active.toLowerCase() !== 'inactive'
        : true;

      const { error } = await supabase.from('subscriptions').insert({
        customer_name: sub.customer_name.trim(),
        contact_email: sub.contact_email?.trim() || null,
        contact_phone: sub.contact_phone?.trim() || null,
        address: sub.address?.trim() || null,
        subscription_type: sub.subscription_type.trim(),
        billing_amount: billingAmount,
        billing_cycle: sub.billing_cycle.trim(),
        is_active: isActive,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      if (error) {
        errors.push(`Failed to import ${sub.customer_name}: ${error.message}`);
        failedCount++;
      } else {
        successCount++;
      }
    } catch (error: any) {
      errors.push(
        `Error importing ${sub.customer_name}: ${error.message}`
      );
      failedCount++;
    }
  }

  return { success: successCount, failed: failedCount, errors };
};

export const validateSubscriptionData = (
  row: SubscriptionImportRow
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!row.customer_name || row.customer_name.trim() === '') {
    errors.push('Customer name is required');
  }

  if (!row.subscription_type || row.subscription_type.trim() === '') {
    errors.push('Subscription type is required');
  }

  if (!row.billing_amount) {
    errors.push('Billing amount is required');
  } else {
    const amount = parseFloat(String(row.billing_amount));
    if (isNaN(amount) || amount < 0) {
      errors.push('Billing amount must be a valid positive number');
    }
  }

  if (!row.billing_cycle || row.billing_cycle.trim() === '') {
    errors.push('Billing cycle is required');
  } else {
    const validCycles = ['monthly', 'quarterly', 'yearly'];
    if (!validCycles.includes(row.billing_cycle.toLowerCase())) {
      errors.push(
        `Billing cycle must be one of: ${validCycles.join(', ')}`
      );
    }
  }

  if (row.contact_email && !isValidEmail(row.contact_email)) {
    errors.push('Invalid email format');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const generateSampleCSV = (): string => {
  const headers = [
    'customer_name',
    'contact_email',
    'contact_phone',
    'address',
    'subscription_type',
    'billing_amount',
    'billing_cycle',
    'is_active',
  ];

  const sampleRows = [
    [
      'John Doe',
      'john@example.com',
      '+960 123 4567',
      '123 Main St',
      'residential',
      '150',
      'monthly',
      'Active',
    ],
    [
      'Business Ltd',
      'info@business.com',
      '+960 987 6543',
      '456 Business Ave',
      'commercial',
      '500',
      'monthly',
      'Active',
    ],
  ];

  const csv = [headers, ...sampleRows]
    .map((row) => row.map((cell) => `"${cell}"`).join(','))
    .join('\n');

  return csv;
};

export const downloadSampleCSV = (): void => {
  const csv = generateSampleCSV();
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', 'subscription-template.csv');
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
