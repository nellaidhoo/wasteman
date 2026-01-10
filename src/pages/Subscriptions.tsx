import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Subscription } from '../types';
import { toast } from 'react-hot-toast';
import {
  Plus,
  Search,
  Edit,
  Trash,
  Power,
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  Download,
  Upload
} from 'lucide-react';
import { format } from 'date-fns';
import {
  exportSubscriptions,
  importSubscriptions,
  bulkInsertSubscriptions,
  downloadSampleCSV,
} from '../utils/subscriptionImportExport';

const Subscriptions: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [filteredSubscriptions, setFilteredSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [filterType, setFilterType] = useState<'all' | 'household' | 'business' | 'institution'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    house_name: '',
    contact_number: '',
    email: '',
    address: '',
    client_type: 'household' as 'household' | 'business' | 'institution',
    monthly_fee: '',
    service_start_date: format(new Date(), 'yyyy-MM-dd'),
  });

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  useEffect(() => {
    filterSubscriptions();
  }, [subscriptions, searchTerm, filterStatus, filterType]);

  const fetchSubscriptions = async () => {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSubscriptions(data || []);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      toast.error('Failed to fetch subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const filterSubscriptions = () => {
    let filtered = [...subscriptions];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (sub) =>
          sub.full_name.toLowerCase().includes(term) ||
          sub.email.toLowerCase().includes(term) ||
          sub.contact_number.includes(term) ||
          sub.address.toLowerCase().includes(term)
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((sub) => sub.status === filterStatus);
    }

    if (filterType !== 'all') {
      filtered = filtered.filter((sub) => sub.client_type === filterType);
    }

    setFilteredSubscriptions(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        const { error } = await supabase
          .from('subscriptions')
          .update({
            ...formData,
            monthly_fee: parseFloat(formData.monthly_fee),
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Subscription updated successfully');
      } else {
        const { error } = await supabase
          .from('subscriptions')
          .insert({
            ...formData,
            monthly_fee: parseFloat(formData.monthly_fee),
            status: 'active',
          });

        if (error) throw error;
        toast.success('Subscription created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchSubscriptions();
    } catch (error) {
      console.error('Error saving subscription:', error);
      toast.error('Failed to save subscription');
    }
  };

  const handleEdit = (subscription: Subscription) => {
    setEditingId(subscription.id);
    setFormData({
      full_name: subscription.full_name,
      house_name: subscription.house_name,
      contact_number: subscription.contact_number,
      email: subscription.email,
      address: subscription.address,
      client_type: subscription.client_type,
      monthly_fee: subscription.monthly_fee.toString(),
      service_start_date: subscription.service_start_date,
    });
    setShowModal(true);
  };

  const handleToggleStatus = async (subscription: Subscription) => {
    const newStatus = subscription.status === 'active' ? 'inactive' : 'active';
    const updates: any = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    if (newStatus === 'inactive') {
      updates.deactivated_at = new Date().toISOString();
    } else {
      updates.deactivated_at = null;
    }

    try {
      const { error } = await supabase
        .from('subscriptions')
        .update(updates)
        .eq('id', subscription.id);

      if (error) throw error;
      toast.success(`Subscription ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
      fetchSubscriptions();
    } catch (error) {
      console.error('Error toggling subscription status:', error);
      toast.error('Failed to update subscription status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subscription?')) return;

    try {
      const { error } = await supabase
        .from('subscriptions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Subscription deleted successfully');
      fetchSubscriptions();
    } catch (error) {
      console.error('Error deleting subscription:', error);
      toast.error('Failed to delete subscription');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      full_name: '',
      house_name: '',
      contact_number: '',
      email: '',
      address: '',
      client_type: 'household',
      monthly_fee: '',
      service_start_date: format(new Date(), 'yyyy-MM-dd'),
    });
  };

  const handleImportFile = async (file: File) => {
    if (!file) return;

    setImporting(true);
    try {
      const importedData = await importSubscriptions(file);
      const result = await bulkInsertSubscriptions(importedData);

      if (result.success > 0) {
        toast.success(`Successfully imported ${result.success} subscriptions`);
        fetchSubscriptions();
      }

      if (result.errors.length > 0) {
        const errorMessage = result.errors.slice(0, 3).join(', ');
        toast.error(
          `${result.failed} subscriptions failed: ${errorMessage}${
            result.errors.length > 3 ? '...' : ''
          }`
        );
      }

      setShowImportModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to import subscriptions');
    } finally {
      setImporting(false);
    }
  };

  const handleExport = () => {
    if (filteredSubscriptions.length === 0) {
      toast.error('No subscriptions to export');
      return;
    }
    exportSubscriptions(filteredSubscriptions);
    toast.success('Subscriptions exported successfully');
  };

  const getClientTypeBadge = (type: string) => {
    const colors = {
      household: 'bg-blue-100 text-blue-700',
      business: 'bg-green-100 text-green-700',
      institution: 'bg-purple-100 text-purple-700',
    };
    return colors[type as keyof typeof colors] || colors.household;
  };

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
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Subscriptions</h1>
          <p className="text-gray-600">Manage client subscriptions</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleExport}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg flex items-center gap-2 transition"
            title="Export selected or filtered subscriptions"
          >
            <Download className="w-5 h-5" />
            Export
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-3 rounded-lg flex items-center gap-2 transition"
            title="Import subscriptions from CSV file"
          >
            <Upload className="w-5 h-5" />
            Import
          </button>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition"
          >
            <Plus className="w-5 h-5" />
            Add Subscription
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name, email, contact, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
          >
            <option value="all">All Types</option>
            <option value="household">Household</option>
            <option value="business">Business</option>
            <option value="institution">Institution</option>
          </select>
        </div>
        <p className="text-sm text-gray-600 mt-4">
          Showing {filteredSubscriptions.length} of {subscriptions.length} subscriptions
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredSubscriptions.map((subscription) => (
          <div
            key={subscription.id}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-xl font-bold text-gray-800">{subscription.full_name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getClientTypeBadge(subscription.client_type)}`}>
                    {subscription.client_type}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      subscription.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {subscription.status}
                  </span>
                </div>
                <p className="text-gray-600 mb-3">{subscription.house_name}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm">{subscription.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span className="text-sm">{subscription.contact_number}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">{subscription.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm">{format(new Date(subscription.service_start_date), 'MMM dd, yyyy')}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <span className="text-lg font-semibold text-gray-800">
                    MVR {subscription.monthly_fee.toFixed(2)}/month
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(subscription)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                  title="Edit"
                >
                  <Edit className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleToggleStatus(subscription)}
                  className={`p-2 rounded-lg transition ${
                    subscription.status === 'active'
                      ? 'text-orange-600 hover:bg-orange-50'
                      : 'text-green-600 hover:bg-green-50'
                  }`}
                  title={subscription.status === 'active' ? 'Deactivate' : 'Activate'}
                >
                  <Power className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDelete(subscription.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Delete"
                >
                  <Trash className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredSubscriptions.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-gray-500">No subscriptions found</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-800">
                {editingId ? 'Edit Subscription' : 'Add New Subscription'}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    House/Building Name
                  </label>
                  <input
                    type="text"
                    value={formData.house_name}
                    onChange={(e) => setFormData({ ...formData, house_name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    value={formData.contact_number}
                    onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Client Type
                  </label>
                  <select
                    value={formData.client_type}
                    onChange={(e) => setFormData({ ...formData, client_type: e.target.value as any })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  >
                    <option value="household">Household</option>
                    <option value="business">Business</option>
                    <option value="institution">Institution</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Monthly Fee (MVR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.monthly_fee}
                    onChange={(e) => setFormData({ ...formData, monthly_fee: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Service Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.service_start_date}
                    onChange={(e) => setFormData({ ...formData, service_start_date: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition"
                >
                  {editingId ? 'Update Subscription' : 'Create Subscription'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Import Subscriptions</h2>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select CSV File
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleImportFile(file);
                      }
                    }}
                    disabled={importing}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900 font-medium mb-2">File Format Requirements:</p>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li>• CSV format with headers</li>
                  <li>• Required columns: customer_name, subscription_type, billing_amount, billing_cycle</li>
                  <li>• Optional columns: contact_email, contact_phone, address, is_active</li>
                  <li>• Billing cycle: monthly, quarterly, or yearly</li>
                </ul>
              </div>

              <button
                onClick={() => downloadSampleCSV()}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 rounded-lg transition text-sm"
              >
                Download Sample Template
              </button>

              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                disabled={importing}
                className="w-full px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition disabled:opacity-50"
              >
                {importing ? 'Importing...' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Subscriptions;
