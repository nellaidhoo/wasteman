import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Bill } from '../types';
import { toast } from 'react-hot-toast';
import { FileText, Download, DollarSign, Calendar, Mail, Check, X as XIcon, FileDown } from 'lucide-react';
import { format, addDays } from 'date-fns';
import Papa from 'papaparse';
import { downloadBillPDF } from '../utils/pdfService';
import { sendEmail, generateBillingEmailBody, generateReminderEmailBody } from '../utils/emailService';

const Billing: React.FC = () => {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async () => {
    try {
      const { data, error } = await supabase
        .from('bills')
        .select('*, subscription:subscriptions(*)')
        .order('billing_date', { ascending: false });

      if (error) throw error;
      setBills(data || []);
    } catch (error) {
      console.error('Error fetching bills:', error);
      toast.error('Failed to fetch bills');
    } finally {
      setLoading(false);
    }
  };

  const generateBills = async () => {
    setGenerating(true);
    try {
      const { data: existingBills } = await supabase
        .from('bills')
        .select('id')
        .eq('billing_month', selectedMonth);

      if (existingBills && existingBills.length > 0) {
        toast.error('Bills already generated for this month');
        setGenerating(false);
        return;
      }

      const { data: billingConfig } = await supabase
        .from('billing_config')
        .select('*')
        .maybeSingle();

      const dueDate = billingConfig
        ? addDays(new Date(), billingConfig.due_days_after_generation)
        : addDays(new Date(), 15);

      const { data: activeSubscriptions, error: subError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('status', 'active');

      if (subError) throw subError;

      if (!activeSubscriptions || activeSubscriptions.length === 0) {
        toast.error('No active subscriptions found');
        setGenerating(false);
        return;
      }

      const billsToInsert = activeSubscriptions.map((sub) => ({
        subscription_id: sub.id,
        amount: sub.monthly_fee,
        billing_date: new Date().toISOString().split('T')[0],
        billing_month: selectedMonth,
        payment_status: 'unpaid',
        unpaid_date: new Date().toISOString(),
        due_date: dueDate.toISOString().split('T')[0],
        penalty_amount: 0,
        total_amount: sub.monthly_fee,
        is_overdue: false,
      }));

      const { error: insertError } = await supabase
        .from('bills')
        .insert(billsToInsert);

      if (insertError) throw insertError;

      let emailsSent = 0;
      for (const sub of activeSubscriptions) {
        const emailBody = generateBillingEmailBody(
          sub.full_name,
          sub.monthly_fee,
          format(new Date(selectedMonth), 'MMMM yyyy'),
          format(dueDate, 'MMMM dd, yyyy')
        );

        const result = await sendEmail({
          to: sub.email,
          subject: `Monthly Bill - ${format(new Date(selectedMonth), 'MMMM yyyy')}`,
          body: emailBody,
          isHtml: true,
        });

        if (result.success) emailsSent++;
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      toast.success(`Generated ${billsToInsert.length} bills. Sent ${emailsSent} emails.`);
      setShowGenerateModal(false);
      fetchBills();
    } catch (error) {
      console.error('Error generating bills:', error);
      toast.error('Failed to generate bills');
    } finally {
      setGenerating(false);
    }
  };

  const togglePaymentStatus = async (bill: Bill) => {
    const newStatus = bill.payment_status === 'paid' ? 'unpaid' : 'paid';
    const updates: any = {
      payment_status: newStatus,
    };

    if (newStatus === 'paid') {
      updates.paid_date = new Date().toISOString();
      updates.unpaid_date = null;
    } else {
      updates.paid_date = null;
      updates.unpaid_date = new Date().toISOString();
    }

    try {
      const { error } = await supabase
        .from('bills')
        .update(updates)
        .eq('id', bill.id);

      if (error) throw error;
      toast.success(`Bill marked as ${newStatus}`);
      fetchBills();
    } catch (error) {
      console.error('Error updating bill:', error);
      toast.error('Failed to update bill');
    }
  };

  const sendReminder = async (bill: Bill) => {
    if (!bill.subscription) return;

    try {
      const daysOverdue = bill.due_date
        ? Math.floor((new Date().getTime() - new Date(bill.due_date).getTime()) / (1000 * 60 * 60 * 24))
        : 0;

      const emailBody = generateReminderEmailBody(
        bill.subscription.full_name,
        Number(bill.total_amount || bill.amount),
        bill.due_date ? format(new Date(bill.due_date), 'MMMM dd, yyyy') : 'N/A',
        daysOverdue > 0 ? daysOverdue : undefined
      );

      const result = await sendEmail({
        to: bill.subscription.email,
        subject: `Payment Reminder - ${format(new Date(bill.billing_month), 'MMMM yyyy')}`,
        body: emailBody,
        isHtml: true,
      });

      if (result.success) {
        toast.success('Reminder email sent');
      } else {
        toast.error('Failed to send reminder');
      }
    } catch (error) {
      console.error('Error sending reminder:', error);
      toast.error('Failed to send reminder');
    }
  };

  const exportToCSV = () => {
    const csvData = bills.map((bill) => ({
      'Client Name': bill.subscription?.full_name || '',
      'Email': bill.subscription?.email || '',
      'Amount (MVR)': bill.amount,
      'Billing Month': format(new Date(bill.billing_month), 'MMMM yyyy'),
      'Billing Date': format(new Date(bill.billing_date), 'MMM dd, yyyy'),
      'Payment Status': bill.payment_status,
      'Paid Date': bill.paid_date ? format(new Date(bill.paid_date), 'MMM dd, yyyy') : 'N/A',
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `billing-records-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    toast.success('Billing records exported');
  };

  const currentMonthBills = bills.filter(b => b.billing_month === format(new Date(), 'yyyy-MM'));
  const totalBills = currentMonthBills.length;
  const paidBills = currentMonthBills.filter(b => b.payment_status === 'paid').length;
  const totalRevenue = currentMonthBills.filter(b => b.payment_status === 'paid')
    .reduce((sum, b) => sum + Number(b.amount), 0);
  const pendingAmount = currentMonthBills.filter(b => b.payment_status === 'unpaid')
    .reduce((sum, b) => sum + Number(b.amount), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Billing</h1>
          <p className="text-gray-600">Manage monthly bills and payments</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToCSV}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition"
          >
            <Download className="w-5 h-5" />
            Export CSV
          </button>
          <button
            onClick={() => setShowGenerateModal(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition"
          >
            <FileText className="w-5 h-5" />
            Generate Bills
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Total Bills</span>
            <FileText className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalBills}</p>
          <p className="text-sm text-gray-500 mt-1">This month</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Paid Bills</span>
            <Check className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{paidBills}</p>
          <p className="text-sm text-gray-500 mt-1">Out of {totalBills}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Total Revenue</span>
            <DollarSign className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">MVR {totalRevenue.toFixed(2)}</p>
          <p className="text-sm text-gray-500 mt-1">Collected</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Pending Amount</span>
            <XIcon className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">MVR {pendingAmount.toFixed(2)}</p>
          <p className="text-sm text-gray-500 mt-1">{totalBills - paidBills} unpaid</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Client</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Email</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Amount</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Billing Month</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-800">
                      {bill.subscription?.full_name || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {bill.subscription?.email || 'N/A'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-gray-800">
                      MVR {Number(bill.amount).toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {format(new Date(bill.billing_month), 'MMMM yyyy')}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        bill.payment_status === 'paid'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {bill.payment_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {bill.paid_date
                      ? format(new Date(bill.paid_date), 'MMM dd, yyyy')
                      : format(new Date(bill.billing_date), 'MMM dd, yyyy')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => bill.subscription && downloadBillPDF(bill, bill.subscription)}
                        className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition"
                        title="Download PDF"
                      >
                        <FileDown className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => togglePaymentStatus(bill)}
                        className={`p-2 rounded-lg transition ${
                          bill.payment_status === 'paid'
                            ? 'text-orange-600 hover:bg-orange-50'
                            : 'text-green-600 hover:bg-green-50'
                        }`}
                        title={bill.payment_status === 'paid' ? 'Mark as Unpaid' : 'Mark as Paid'}
                      >
                        {bill.payment_status === 'paid' ? (
                          <XIcon className="w-5 h-5" />
                        ) : (
                          <Check className="w-5 h-5" />
                        )}
                      </button>
                      {bill.payment_status === 'unpaid' && (
                        <button
                          onClick={() => sendReminder(bill)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Send Reminder"
                        >
                          <Mail className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {bills.length === 0 && (
            <div className="p-12 text-center text-gray-500">
              No bills found. Generate bills to get started.
            </div>
          )}
        </div>
      </div>

      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Generate Bills</h2>
            <p className="text-gray-600 mb-6">
              Select the billing month to generate bills for all active subscriptions.
            </p>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Billing Month
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={generateBills}
                disabled={generating}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition disabled:opacity-50"
              >
                {generating ? 'Generating...' : 'Generate Bills'}
              </button>
              <button
                onClick={() => setShowGenerateModal(false)}
                disabled={generating}
                className="px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Billing;
