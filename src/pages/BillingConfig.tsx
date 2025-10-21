import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BillingConfig as BillingConfigType } from '../types';
import { toast } from 'react-hot-toast';
import { Save, Settings, Calendar, DollarSign, Power } from 'lucide-react';

const BillingConfig: React.FC = () => {
  const [config, setConfig] = useState<BillingConfigType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    auto_generate_enabled: false,
    generation_day: 1,
    reminder_days_before: 7,
    due_days_after_generation: 15,
    late_payment_penalty_enabled: false,
    penalty_percentage: 5.0,
    penalty_flat_amount: 0,
    auto_deactivate_enabled: false,
    auto_deactivate_after_days: 90,
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('billing_config')
        .select('*')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setConfig(data);
        setFormData({
          auto_generate_enabled: data.auto_generate_enabled,
          generation_day: data.generation_day,
          reminder_days_before: data.reminder_days_before,
          due_days_after_generation: data.due_days_after_generation,
          late_payment_penalty_enabled: data.late_payment_penalty_enabled,
          penalty_percentage: data.penalty_percentage,
          penalty_flat_amount: data.penalty_flat_amount,
          auto_deactivate_enabled: data.auto_deactivate_enabled,
          auto_deactivate_after_days: data.auto_deactivate_after_days,
        });
      }
    } catch (error) {
      console.error('Error fetching billing config:', error);
      toast.error('Failed to fetch billing configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (config) {
        const { error } = await supabase
          .from('billing_config')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', config.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('billing_config')
          .insert(formData);

        if (error) throw error;
      }

      toast.success('Billing configuration saved successfully');
      fetchConfig();
    } catch (error) {
      console.error('Error saving billing config:', error);
      toast.error('Failed to save billing configuration');
    } finally {
      setSaving(false);
    }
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Billing Configuration</h1>
        <p className="text-gray-600">Configure automated billing and payment settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-6">
                <Calendar className="w-6 h-6 text-green-600" />
                <h2 className="text-xl font-bold text-gray-800">Automated Bill Generation</h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="auto_generate"
                    checked={formData.auto_generate_enabled}
                    onChange={(e) =>
                      setFormData({ ...formData, auto_generate_enabled: e.target.checked })
                    }
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                  />
                  <label htmlFor="auto_generate" className="text-sm font-medium text-gray-700">
                    Enable Automatic Bill Generation
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Generation Day (1-28)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="28"
                      value={formData.generation_day}
                      onChange={(e) =>
                        setFormData({ ...formData, generation_day: parseInt(e.target.value) })
                      }
                      disabled={!formData.auto_generate_enabled}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Due Days After Generation
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.due_days_after_generation}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          due_days_after_generation: parseInt(e.target.value),
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reminder Days Before Due
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.reminder_days_before}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reminder_days_before: parseInt(e.target.value),
                        })
                      }
                      disabled={!formData.auto_generate_enabled}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:bg-gray-100"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-6">
                <DollarSign className="w-6 h-6 text-orange-600" />
                <h2 className="text-xl font-bold text-gray-800">Late Payment Penalties</h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="penalty_enabled"
                    checked={formData.late_payment_penalty_enabled}
                    onChange={(e) =>
                      setFormData({ ...formData, late_payment_penalty_enabled: e.target.checked })
                    }
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                  />
                  <label htmlFor="penalty_enabled" className="text-sm font-medium text-gray-700">
                    Enable Late Payment Penalties
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Penalty Percentage (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.penalty_percentage}
                      onChange={(e) =>
                        setFormData({ ...formData, penalty_percentage: parseFloat(e.target.value) })
                      }
                      disabled={!formData.late_payment_penalty_enabled}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Penalty Flat Amount (MVR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.penalty_flat_amount}
                      onChange={(e) =>
                        setFormData({ ...formData, penalty_flat_amount: parseFloat(e.target.value) })
                      }
                      disabled={!formData.late_payment_penalty_enabled}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:bg-gray-100"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-6">
                <Power className="w-6 h-6 text-red-600" />
                <h2 className="text-xl font-bold text-gray-800">Auto-Deactivation</h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="auto_deactivate"
                    checked={formData.auto_deactivate_enabled}
                    onChange={(e) =>
                      setFormData({ ...formData, auto_deactivate_enabled: e.target.checked })
                    }
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                  />
                  <label htmlFor="auto_deactivate" className="text-sm font-medium text-gray-700">
                    Enable Auto-Deactivation for Non-Payment
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deactivate After (Days Overdue)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.auto_deactivate_after_days}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        auto_deactivate_after_days: parseInt(e.target.value),
                      })
                    }
                    disabled={!formData.auto_deactivate_enabled}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none disabled:bg-gray-100"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <div className="flex items-center gap-3 mb-4">
              <Settings className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-bold text-blue-900">Configuration Guide</h3>
            </div>
            <div className="space-y-3 text-sm text-blue-800">
              <div>
                <p className="font-semibold mb-1">Automated Billing</p>
                <p>Bills will be automatically generated on the specified day of each month.</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Payment Reminders</p>
                <p>Email reminders will be sent before the due date automatically.</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Late Penalties</p>
                <p>Penalties can be a percentage of the bill amount or a flat fee.</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Auto-Deactivation</p>
                <p>Subscriptions will be automatically deactivated after extended non-payment.</p>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 rounded-xl p-6 border border-orange-200">
            <h3 className="text-lg font-bold text-orange-900 mb-3">Important Notes</h3>
            <ul className="space-y-2 text-sm text-orange-800">
              <li>• Changes take effect immediately</li>
              <li>• Existing bills are not affected</li>
              <li>• Test thoroughly before enabling automation</li>
              <li>• Monitor automated processes regularly</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingConfig;
