import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'react-hot-toast';
import { Download, TrendingUp, Calendar, DollarSign } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import Papa from 'papaparse';

interface MonthlyRevenue {
  month: string;
  revenue: number;
  bills: number;
  paidBills: number;
  collectionRate: number;
}

const Reports: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [monthlyData, setMonthlyData] = useState<MonthlyRevenue[]>([]);
  const [clientTypeData, setClientTypeData] = useState<any[]>([]);
  const [startDate, setStartDate] = useState(format(subMonths(new Date(), 11), 'yyyy-MM'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM'));

  useEffect(() => {
    fetchReportData();
  }, [startDate, endDate]);

  const fetchReportData = async () => {
    try {
      const { data: bills, error: billsError } = await supabase
        .from('bills')
        .select('*, subscription:subscriptions(client_type)')
        .gte('billing_month', startDate)
        .lte('billing_month', endDate)
        .order('billing_month');

      if (billsError) throw billsError;

      const monthlyMap = new Map<string, MonthlyRevenue>();
      const clientTypeMap = new Map<string, { revenue: number; count: number }>();

      bills?.forEach((bill) => {
        const month = bill.billing_month;
        const existing = monthlyMap.get(month) || {
          month,
          revenue: 0,
          bills: 0,
          paidBills: 0,
          collectionRate: 0,
        };

        existing.bills++;
        if (bill.payment_status === 'paid') {
          existing.revenue += Number(bill.amount);
          existing.paidBills++;
        }
        existing.collectionRate = (existing.paidBills / existing.bills) * 100;

        monthlyMap.set(month, existing);

        if (bill.subscription?.client_type) {
          const type = bill.subscription.client_type;
          const typeData = clientTypeMap.get(type) || { revenue: 0, count: 0 };
          if (bill.payment_status === 'paid') {
            typeData.revenue += Number(bill.amount);
            typeData.count++;
          }
          clientTypeMap.set(type, typeData);
        }
      });

      const monthlyArray = Array.from(monthlyMap.values()).map((item) => ({
        ...item,
        month: format(new Date(item.month), 'MMM yyyy'),
      }));

      const clientTypeArray = Array.from(clientTypeMap.entries()).map(([name, data]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        revenue: data.revenue,
        count: data.count,
      }));

      setMonthlyData(monthlyArray);
      setClientTypeData(clientTypeArray);
    } catch (error) {
      console.error('Error fetching report data:', error);
      toast.error('Failed to fetch report data');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    const csvData = monthlyData.map((item) => ({
      Month: item.month,
      'Total Bills': item.bills,
      'Paid Bills': item.paidBills,
      'Revenue (MVR)': item.revenue.toFixed(2),
      'Collection Rate (%)': item.collectionRate.toFixed(2),
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    toast.success('Report exported successfully');
  };

  const totalRevenue = monthlyData.reduce((sum, item) => sum + item.revenue, 0);
  const totalBills = monthlyData.reduce((sum, item) => sum + item.bills, 0);
  const totalPaidBills = monthlyData.reduce((sum, item) => sum + item.paidBills, 0);
  const averageCollectionRate =
    totalBills > 0 ? (totalPaidBills / totalBills) * 100 : 0;

  const COLORS = ['#16a34a', '#3b82f6', '#8b5cf6', '#f59e0b'];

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
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Reports & Analytics</h1>
          <p className="text-gray-600">Revenue trends and collection analytics</p>
        </div>
        <button
          onClick={exportReport}
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition"
        >
          <Download className="w-5 h-5" />
          Export Report
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Calendar className="w-5 h-5 text-gray-600" />
          <span className="font-medium text-gray-700">Date Range</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Month</label>
            <input
              type="month"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Month</label>
            <input
              type="month"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Total Revenue</span>
            <DollarSign className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">MVR {totalRevenue.toFixed(2)}</p>
          <p className="text-sm text-gray-500 mt-1">Period total</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Total Bills</span>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalBills}</p>
          <p className="text-sm text-gray-500 mt-1">Generated</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Paid Bills</span>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalPaidBills}</p>
          <p className="text-sm text-gray-500 mt-1">Collected</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Collection Rate</span>
            <TrendingUp className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{averageCollectionRate.toFixed(1)}%</p>
          <p className="text-sm text-gray-500 mt-1">Average</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#16a34a"
                strokeWidth={2}
                name="Revenue (MVR)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Collection Rate</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="collectionRate"
                stroke="#8b5cf6"
                strokeWidth={2}
                name="Collection Rate (%)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Bills by Month</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="bills" fill="#3b82f6" name="Total Bills" />
              <Bar dataKey="paidBills" fill="#16a34a" name="Paid Bills" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Revenue by Client Type</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={clientTypeData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="revenue"
              >
                {clientTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Reports;
