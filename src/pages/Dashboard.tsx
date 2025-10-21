import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { DashboardStats } from '../types';
import { Users, DollarSign, FileText, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    inactiveSubscriptions: 0,
    monthlyRevenue: 0,
    pendingAmount: 0,
    totalBillsThisMonth: 0,
    paidBillsThisMonth: 0,
  });
  const [loading, setLoading] = useState(true);

  const currentMonth = format(new Date(), 'yyyy-MM');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data: subscriptions } = await supabase
        .from('subscriptions')
        .select('status');

      const { data: bills } = await supabase
        .from('bills')
        .select('amount, payment_status, billing_month')
        .eq('billing_month', currentMonth);

      const totalSubscriptions = subscriptions?.length || 0;
      const activeSubscriptions = subscriptions?.filter(s => s.status === 'active').length || 0;
      const inactiveSubscriptions = subscriptions?.filter(s => s.status === 'inactive').length || 0;

      const totalBillsThisMonth = bills?.length || 0;
      const paidBillsThisMonth = bills?.filter(b => b.payment_status === 'paid').length || 0;
      const monthlyRevenue = bills?.filter(b => b.payment_status === 'paid')
        .reduce((sum, b) => sum + Number(b.amount), 0) || 0;
      const pendingAmount = bills?.filter(b => b.payment_status === 'unpaid')
        .reduce((sum, b) => sum + Number(b.amount), 0) || 0;

      setStats({
        totalSubscriptions,
        activeSubscriptions,
        inactiveSubscriptions,
        monthlyRevenue,
        pendingAmount,
        totalBillsThisMonth,
        paidBillsThisMonth,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    icon: React.ReactNode;
    color: string;
    subtitle?: string;
  }> = ({ title, value, icon, color, subtitle }) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${color}`}>
          {icon}
        </div>
      </div>
      <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-2">{subtitle}</p>}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-gray-600">Welcome to Nellaidhoo Waste Management System</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Subscriptions"
          value={stats.totalSubscriptions}
          icon={<Users className="w-6 h-6 text-blue-600" />}
          color="bg-blue-100"
          subtitle={`${stats.activeSubscriptions} Active, ${stats.inactiveSubscriptions} Inactive`}
        />
        <StatCard
          title="Monthly Revenue"
          value={`MVR ${stats.monthlyRevenue.toFixed(2)}`}
          icon={<DollarSign className="w-6 h-6 text-green-600" />}
          color="bg-green-100"
          subtitle={`From ${stats.paidBillsThisMonth} paid bills`}
        />
        <StatCard
          title="Pending Amount"
          value={`MVR ${stats.pendingAmount.toFixed(2)}`}
          icon={<AlertCircle className="w-6 h-6 text-orange-600" />}
          color="bg-orange-100"
          subtitle={`${stats.totalBillsThisMonth - stats.paidBillsThisMonth} unpaid bills`}
        />
        <StatCard
          title="Total Bills (This Month)"
          value={stats.totalBillsThisMonth}
          icon={<FileText className="w-6 h-6 text-purple-600" />}
          color="bg-purple-100"
          subtitle={`${stats.paidBillsThisMonth} paid, ${stats.totalBillsThisMonth - stats.paidBillsThisMonth} unpaid`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Subscription Status</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Active Subscriptions</span>
                <span className="font-semibold text-green-600">{stats.activeSubscriptions}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all"
                  style={{
                    width: `${stats.totalSubscriptions > 0
                      ? (stats.activeSubscriptions / stats.totalSubscriptions) * 100
                      : 0}%`
                  }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Inactive Subscriptions</span>
                <span className="font-semibold text-gray-600">{stats.inactiveSubscriptions}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-gray-600 h-3 rounded-full transition-all"
                  style={{
                    width: `${stats.totalSubscriptions > 0
                      ? (stats.inactiveSubscriptions / stats.totalSubscriptions) * 100
                      : 0}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Payment Status</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Paid Bills</span>
                <span className="font-semibold text-green-600">{stats.paidBillsThisMonth}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all"
                  style={{
                    width: `${stats.totalBillsThisMonth > 0
                      ? (stats.paidBillsThisMonth / stats.totalBillsThisMonth) * 100
                      : 0}%`
                  }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Unpaid Bills</span>
                <span className="font-semibold text-orange-600">
                  {stats.totalBillsThisMonth - stats.paidBillsThisMonth}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-orange-600 h-3 rounded-full transition-all"
                  style={{
                    width: `${stats.totalBillsThisMonth > 0
                      ? ((stats.totalBillsThisMonth - stats.paidBillsThisMonth) / stats.totalBillsThisMonth) * 100
                      : 0}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
