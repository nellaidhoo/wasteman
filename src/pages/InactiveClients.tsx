import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Subscription } from '../types';
import { toast } from 'react-hot-toast';
import { Search, Power, Mail, Phone, MapPin, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const InactiveClients: React.FC = () => {
  const [inactiveClients, setInactiveClients] = useState<Subscription[]>([]);
  const [filteredClients, setFilteredClients] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchInactiveClients();
  }, []);

  useEffect(() => {
    filterClients();
  }, [inactiveClients, searchTerm]);

  const fetchInactiveClients = async () => {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('status', 'inactive')
        .order('deactivated_at', { ascending: false });

      if (error) throw error;
      setInactiveClients(data || []);
    } catch (error) {
      console.error('Error fetching inactive clients:', error);
      toast.error('Failed to fetch inactive clients');
    } finally {
      setLoading(false);
    }
  };

  const filterClients = () => {
    if (!searchTerm) {
      setFilteredClients(inactiveClients);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = inactiveClients.filter(
      (client) =>
        client.full_name.toLowerCase().includes(term) ||
        client.email.toLowerCase().includes(term) ||
        client.contact_number.includes(term) ||
        client.address.toLowerCase().includes(term)
    );
    setFilteredClients(filtered);
  };

  const handleReactivate = async (id: string) => {
    if (!confirm('Are you sure you want to reactivate this subscription?')) return;

    try {
      const { error } = await supabase
        .from('subscriptions')
        .update({
          status: 'active',
          deactivated_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;
      toast.success('Subscription reactivated successfully');
      fetchInactiveClients();
    } catch (error) {
      console.error('Error reactivating subscription:', error);
      toast.error('Failed to reactivate subscription');
    }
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Inactive Clients</h1>
        <p className="text-gray-600">Manage deactivated subscriptions</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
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
        <p className="text-sm text-gray-600 mt-4">
          Showing {filteredClients.length} of {inactiveClients.length} inactive clients
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredClients.map((client) => (
          <div
            key={client.id}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-xl font-bold text-gray-800">{client.full_name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getClientTypeBadge(client.client_type)}`}>
                    {client.client_type}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    Inactive
                  </span>
                </div>
                <p className="text-gray-600 mb-3">{client.house_name}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm">{client.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span className="text-sm">{client.contact_number}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">{client.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm">
                      Deactivated: {client.deactivated_at
                        ? format(new Date(client.deactivated_at), 'MMM dd, yyyy')
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleReactivate(client.id)}
                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition flex items-center gap-2"
                title="Reactivate"
              >
                <Power className="w-5 h-5" />
                <span className="text-sm font-medium">Reactivate</span>
              </button>
            </div>
          </div>
        ))}

        {filteredClients.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-gray-500">
              {searchTerm ? 'No matching inactive clients found' : 'No inactive clients'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InactiveClients;
