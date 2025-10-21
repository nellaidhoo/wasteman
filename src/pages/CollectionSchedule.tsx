import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { CollectionSchedule as CollectionScheduleType, Subscription } from '../types';
import { toast } from 'react-hot-toast';
import {
  Plus,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  X,
  Search,
  Truck,
} from 'lucide-react';
import { format } from 'date-fns';

const CollectionSchedule: React.FC = () => {
  const [schedules, setSchedules] = useState<CollectionScheduleType[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [filteredSchedules, setFilteredSchedules] = useState<CollectionScheduleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'scheduled' | 'completed' | 'missed'>('all');
  const [filterRoute, setFilterRoute] = useState('all');
  const [routes, setRoutes] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    subscription_id: '',
    scheduled_date: format(new Date(), 'yyyy-MM-dd'),
    route_name: '',
    notes: '',
  });

  useEffect(() => {
    fetchSchedules();
    fetchSubscriptions();
  }, []);

  useEffect(() => {
    filterSchedules();
  }, [schedules, searchTerm, filterStatus, filterRoute]);

  const fetchSchedules = async () => {
    try {
      const { data, error } = await supabase
        .from('collection_schedules')
        .select('*, subscription:subscriptions(*)')
        .order('scheduled_date', { ascending: false });

      if (error) throw error;
      setSchedules(data || []);

      const uniqueRoutes = Array.from(
        new Set(data?.map((s) => s.route_name).filter((r) => r) as string[])
      );
      setRoutes(uniqueRoutes);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      toast.error('Failed to fetch collection schedules');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscriptions = async () => {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('status', 'active')
        .order('full_name');

      if (error) throw error;
      setSubscriptions(data || []);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
    }
  };

  const filterSchedules = () => {
    let filtered = [...schedules];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((schedule) =>
        schedule.subscription?.full_name.toLowerCase().includes(term) ||
        schedule.route_name?.toLowerCase().includes(term)
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((schedule) => schedule.collection_status === filterStatus);
    }

    if (filterRoute !== 'all') {
      filtered = filtered.filter((schedule) => schedule.route_name === filterRoute);
    }

    setFilteredSchedules(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { error } = await supabase.from('collection_schedules').insert({
        subscription_id: formData.subscription_id,
        scheduled_date: formData.scheduled_date,
        route_name: formData.route_name,
        notes: formData.notes,
        collection_status: 'scheduled',
      });

      if (error) throw error;
      toast.success('Collection scheduled successfully');
      setShowModal(false);
      resetForm();
      fetchSchedules();
    } catch (error) {
      console.error('Error scheduling collection:', error);
      toast.error('Failed to schedule collection');
    }
  };

  const updateStatus = async (
    id: string,
    status: 'scheduled' | 'completed' | 'missed'
  ) => {
    try {
      const updates: any = {
        collection_status: status,
        updated_at: new Date().toISOString(),
      };

      if (status === 'completed') {
        updates.completed_date = new Date().toISOString().split('T')[0];
      } else {
        updates.completed_date = null;
      }

      const { error } = await supabase
        .from('collection_schedules')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      toast.success(`Collection marked as ${status}`);
      fetchSchedules();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  const deleteSchedule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    try {
      const { error } = await supabase
        .from('collection_schedules')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Schedule deleted successfully');
      fetchSchedules();
    } catch (error) {
      console.error('Error deleting schedule:', error);
      toast.error('Failed to delete schedule');
    }
  };

  const resetForm = () => {
    setFormData({
      subscription_id: '',
      scheduled_date: format(new Date(), 'yyyy-MM-dd'),
      route_name: '',
      notes: '',
    });
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      scheduled: { color: 'bg-blue-100 text-blue-700', icon: Clock },
      completed: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      missed: { color: 'bg-red-100 text-red-700', icon: XCircle },
    };
    return badges[status as keyof typeof badges] || badges.scheduled;
  };

  const totalScheduled = schedules.filter((s) => s.collection_status === 'scheduled').length;
  const totalCompleted = schedules.filter((s) => s.collection_status === 'completed').length;
  const totalMissed = schedules.filter((s) => s.collection_status === 'missed').length;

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
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Collection Schedule</h1>
          <p className="text-gray-600">Manage waste collection routes and schedules</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition"
        >
          <Plus className="w-5 h-5" />
          Schedule Collection
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Total Schedules</span>
            <Calendar className="w-5 h-5 text-gray-600" />
          </div>
          <p className="text-3xl font-bold text-gray-800">{schedules.length}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Scheduled</span>
            <Clock className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-blue-600">{totalScheduled}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Completed</span>
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">{totalCompleted}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Missed</span>
            <XCircle className="w-5 h-5 text-red-600" />
          </div>
          <p className="text-3xl font-bold text-red-600">{totalMissed}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by client or route..."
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
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="missed">Missed</option>
          </select>
          <select
            value={filterRoute}
            onChange={(e) => setFilterRoute(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
          >
            <option value="all">All Routes</option>
            {routes.map((route) => (
              <option key={route} value={route}>
                {route}
              </option>
            ))}
          </select>
        </div>
        <p className="text-sm text-gray-600 mt-4">
          Showing {filteredSchedules.length} of {schedules.length} schedules
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredSchedules.map((schedule) => {
          const statusBadge = getStatusBadge(schedule.collection_status);
          const StatusIcon = statusBadge.icon;

          return (
            <div
              key={schedule.id}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-xl font-bold text-gray-800">
                      {schedule.subscription?.full_name || 'N/A'}
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${statusBadge.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {schedule.collection_status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar className="w-4 h-4" />
                      <span className="text-sm">
                        Scheduled: {format(new Date(schedule.scheduled_date), 'MMM dd, yyyy')}
                      </span>
                    </div>
                    {schedule.completed_date && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        <span className="text-sm">
                          Completed: {format(new Date(schedule.completed_date), 'MMM dd, yyyy')}
                        </span>
                      </div>
                    )}
                    {schedule.route_name && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Truck className="w-4 h-4" />
                        <span className="text-sm">Route: {schedule.route_name}</span>
                      </div>
                    )}
                  </div>

                  {schedule.notes && (
                    <p className="text-sm text-gray-600 italic">Notes: {schedule.notes}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  {schedule.collection_status === 'scheduled' && (
                    <>
                      <button
                        onClick={() => updateStatus(schedule.id, 'completed')}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                        title="Mark as Completed"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => updateStatus(schedule.id, 'missed')}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Mark as Missed"
                      >
                        <XCircle className="w-5 h-5" />
                      </button>
                    </>
                  )}
                  {schedule.collection_status !== 'scheduled' && (
                    <button
                      onClick={() => updateStatus(schedule.id, 'scheduled')}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Mark as Scheduled"
                    >
                      <Clock className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteSchedule(schedule.id)}
                    className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition"
                    title="Delete"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredSchedules.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-gray-500">No collection schedules found</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Schedule Collection</h2>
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Client
                </label>
                <select
                  value={formData.subscription_id}
                  onChange={(e) => setFormData({ ...formData, subscription_id: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="">Select a client</option>
                  {subscriptions.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.full_name} - {sub.house_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Route Name
                </label>
                <input
                  type="text"
                  value={formData.route_name}
                  onChange={(e) => setFormData({ ...formData, route_name: e.target.value })}
                  placeholder="e.g., North Zone, Route A"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  placeholder="Additional notes..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition"
                >
                  Schedule Collection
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
    </div>
  );
};

export default CollectionSchedule;
