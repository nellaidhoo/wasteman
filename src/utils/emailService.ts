import { supabase } from '../lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

interface EmailParams {
  to: string;
  subject: string;
  body: string;
  isHtml?: boolean;
}

export const sendEmail = async (params: EmailParams): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to send email');
    }

    await supabase.from('email_logs').insert({
      recipient_email: params.to,
      subject: params.subject,
      message_type: 'billing',
      status: 'sent',
    });

    return { success: true };
  } catch (error) {
    console.error('Email sending error:', error);

    await supabase.from('email_logs').insert({
      recipient_email: params.to,
      subject: params.subject,
      message_type: 'billing',
      status: 'failed',
      error_message: error instanceof Error ? error.message : 'Unknown error',
    });

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email'
    };
  }
};

export const sendBulkEmails = async (emails: EmailParams[]): Promise<{
  success: number;
  failed: number;
  errors: string[]
}> => {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const email of emails) {
    const result = await sendEmail(email);
    if (result.success) {
      success++;
    } else {
      failed++;
      errors.push(`${email.to}: ${result.error}`);
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return { success, failed, errors };
};

export const generateBillingEmailBody = (
  clientName: string,
  amount: number,
  billingMonth: string,
  dueDate: string
): string => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #16a34a; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
          .amount { font-size: 32px; font-weight: bold; color: #16a34a; margin: 20px 0; }
          .details { background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .footer { text-align: center; color: #6b7280; margin-top: 20px; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Nellaidhoo Waste Management</h1>
          </div>
          <div class="content">
            <h2>Dear ${clientName},</h2>
            <p>Your monthly waste management bill has been generated.</p>

            <div class="details">
              <p><strong>Billing Month:</strong> ${billingMonth}</p>
              <p><strong>Amount Due:</strong></p>
              <div class="amount">MVR ${amount.toFixed(2)}</div>
              <p><strong>Due Date:</strong> ${dueDate}</p>
            </div>

            <p>Please ensure payment is made before the due date to avoid late payment penalties.</p>
            <p>Thank you for your cooperation in keeping Nellaidhoo clean.</p>
          </div>
          <div class="footer">
            <p>Nellaidhoo Council | Waste Management Department</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
    </html>
  `;
};

export const generateReminderEmailBody = (
  clientName: string,
  amount: number,
  dueDate: string,
  daysOverdue?: number
): string => {
  const isOverdue = daysOverdue && daysOverdue > 0;

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: ${isOverdue ? '#dc2626' : '#f59e0b'}; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
          .amount { font-size: 32px; font-weight: bold; color: ${isOverdue ? '#dc2626' : '#f59e0b'}; margin: 20px 0; }
          .details { background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .footer { text-align: center; color: #6b7280; margin-top: 20px; font-size: 14px; }
          .warning { background-color: ${isOverdue ? '#fee2e2' : '#fef3c7'}; border-left: 4px solid ${isOverdue ? '#dc2626' : '#f59e0b'}; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${isOverdue ? 'Overdue Payment Notice' : 'Payment Reminder'}</h1>
          </div>
          <div class="content">
            <h2>Dear ${clientName},</h2>
            ${isOverdue
              ? `<div class="warning">⚠️ Your payment is <strong>${daysOverdue} days overdue</strong>. Please make payment immediately to avoid service disruption.</div>`
              : '<p>This is a friendly reminder about your upcoming waste management payment.</p>'
            }

            <div class="details">
              <p><strong>Amount Due:</strong></p>
              <div class="amount">MVR ${amount.toFixed(2)}</div>
              <p><strong>Due Date:</strong> ${dueDate}</p>
              ${isOverdue ? '<p style="color: #dc2626;"><strong>Status: OVERDUE</strong></p>' : ''}
            </div>

            <p>Please make payment at your earliest convenience to maintain uninterrupted waste collection services.</p>
            <p>If you have already made the payment, please disregard this reminder.</p>
          </div>
          <div class="footer">
            <p>Nellaidhoo Council | Waste Management Department</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
    </html>
  `;
};
