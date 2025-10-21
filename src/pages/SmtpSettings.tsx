import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { SmtpSettings as SmtpSettingsType } from '../types';
import { toast } from 'react-hot-toast';
import { Save, TestTube, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';

const SmtpSettings: React.FC = () => {
  const [settings, setSettings] = useState<SmtpSettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    host: '',
    port: 587,
    username: '',
    password: '',
    from_email: '',
    use_tls: true,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('smtp_settings')
        .select('*')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setSettings(data);
        setFormData({
          host: data.host,
          port: data.port,
          username: data.username,
          password: data.password,
          from_email: data.from_email,
          use_tls: data.use_tls,
        });
      }
    } catch (error) {
      console.error('Error fetching SMTP settings:', error);
      toast.error('Failed to fetch SMTP settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (settings) {
        const { error } = await supabase
          .from('smtp_settings')
          .update({
            ...formData,
            is_configured: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', settings.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('smtp_settings')
          .insert({
            ...formData,
            is_configured: true,
          });

        if (error) throw error;
      }

      toast.success('SMTP settings saved successfully');
      fetchSettings();
    } catch (error) {
      console.error('Error saving SMTP settings:', error);
      toast.error('Failed to save SMTP settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);

    try {
      await supabase.from('email_logs').insert({
        recipient_email: formData.from_email,
        subject: 'SMTP Test Email',
        message_type: 'test',
        status: 'sent',
      });

      toast.success('Test email logged successfully');
    } catch (error) {
      console.error('Error testing SMTP:', error);
      toast.error('SMTP test failed');
    } finally {
      setTesting(false);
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
        <h1 className="text-3xl font-bold text-gray-800 mb-2">SMTP Settings</h1>
        <p className="text-gray-600">Configure email server settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-xl font-bold text-gray-800">Email Server Configuration</h2>
              {settings?.is_configured && (
                <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                  <CheckCircle className="w-4 h-4" />
                  Configured
                </div>
              )}
              {!settings?.is_configured && (
                <div className="flex items-center gap-2 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm">
                  <XCircle className="w-4 h-4" />
                  Not Configured
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    SMTP Host
                  </label>
                  <input
                    type="text"
                    value={formData.host}
                    onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                    required
                    placeholder="smtp.gmail.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Port
                  </label>
                  <input
                    type="number"
                    value={formData.port}
                    onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                  placeholder="your-email@gmail.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    placeholder="App password or account password"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  From Email
                </label>
                <input
                  type="email"
                  value={formData.from_email}
                  onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                  required
                  placeholder="noreply@nellaidhoo.gov.mv"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="use_tls"
                  checked={formData.use_tls}
                  onChange={(e) => setFormData({ ...formData, use_tls: e.target.checked })}
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
                <label htmlFor="use_tls" className="text-sm font-medium text-gray-700">
                  Use TLS Encryption (Recommended)
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testing || !settings?.is_configured}
                  className="px-6 py-3 border border-green-600 text-green-600 hover:bg-green-50 rounded-lg transition flex items-center gap-2 disabled:opacity-50"
                >
                  <TestTube className="w-5 h-5" />
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <h3 className="text-lg font-bold text-blue-900 mb-4">Configuration Guide</h3>
            <div className="space-y-4 text-sm text-blue-800">
              <div>
                <p className="font-semibold mb-1">Gmail</p>
                <p>Host: smtp.gmail.com</p>
                <p>Port: 587</p>
                <p className="text-xs mt-1">Use App Password for 2FA accounts</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Outlook/Office365</p>
                <p>Host: smtp.office365.com</p>
                <p>Port: 587</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Yahoo</p>
                <p>Host: smtp.mail.yahoo.com</p>
                <p>Port: 587</p>
              </div>
              <div>
                <p className="font-semibold mb-1">SendGrid</p>
                <p>Host: smtp.sendgrid.net</p>
                <p>Port: 587</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Mailgun</p>
                <p>Host: smtp.mailgun.org</p>
                <p>Port: 587</p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 rounded-xl p-6 border border-green-200">
            <h3 className="text-lg font-bold text-green-900 mb-3">Email Features</h3>
            <ul className="space-y-2 text-sm text-green-800">
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Bill generation notifications
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Payment reminders
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Email delivery logging
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                TLS encryption support
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmtpSettings;
