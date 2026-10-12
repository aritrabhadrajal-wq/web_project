import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { sseClient } from '../services/sse';
import { ParkingFacility, ParkingSlot } from '../types';
import { BayVisualizer } from '../components/parking/BayVisualizer';
import {
  Building2,
  DollarSign,
  Car,
  CheckCircle,
  Clock,
  Download,
  Plus,
  Wrench,
  TrendingUp,
  MapPin,
  RefreshCw,
  Sliders,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export const ProviderDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'facilities' | 'bookings'>('overview');
  const [selectedFacility, setSelectedFacility] = useState<any | null>(null);

  // New Facility Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newFacName, setNewFacName] = useState('');
  const [newFacAddress, setNewFacAddress] = useState('');
  const [newFacCity, setNewFacCity] = useState('Bangalore');
  const [newFacLat, setNewFacLat] = useState('12.9716');
  const [newFacLng, setNewFacLng] = useState('77.6412');
  const [newFacPhone, setNewFacPhone] = useState('+91 80 4123 9999');
  const [newFacCapacity, setNewFacCapacity] = useState('20');
  const [newFacRate, setNewFacRate] = useState('50');
  const [submittingFac, setSubmittingFac] = useState(false);

  const fetchProviderData = async () => {
    try {
      const res = await api.getProviderOverview();
      if (res.success && res.data) {
        setData(res.data);
        if (res.data.facilities?.length > 0 && !selectedFacility) {
          setSelectedFacility(res.data.facilities[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviderData();
  }, []);

  // Real-time synchronization
  useEffect(() => {
    const unsub1 = sseClient.subscribe('checkin_completed', () => fetchProviderData());
    const unsub2 = sseClient.subscribe('checkout_completed', () => fetchProviderData());
    const unsub3 = sseClient.subscribe('availability_updated', () => fetchProviderData());
    const unsub4 = sseClient.subscribe('slot_status_changed', () => fetchProviderData());

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }, []);

  const handleCreateFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingFac(true);
    try {
      const res = await api.createFacility({
        name: newFacName,
        address: newFacAddress,
        city: newFacCity,
        state: 'Karnataka',
        latitude: parseFloat(newFacLat),
        longitude: parseFloat(newFacLng),
        contactPhone: newFacPhone,
        totalCapacity: parseInt(newFacCapacity, 10),
        pricing: [
          { vehicleCategory: 'CAR', hourlyRate: parseFloat(newFacRate), dailyRate: parseFloat(newFacRate) * 7.5 },
          { vehicleCategory: 'SUV', hourlyRate: parseFloat(newFacRate) * 1.25, dailyRate: parseFloat(newFacRate) * 9 },
          { vehicleCategory: 'MOTORCYCLE', hourlyRate: parseFloat(newFacRate) * 0.4, dailyRate: parseFloat(newFacRate) * 3 },
        ],
      });

      if (res.success) {
        setShowCreateModal(false);
        setNewFacName('');
        setNewFacAddress('');
        fetchProviderData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create facility');
    } finally {
      setSubmittingFac(false);
    }
  };

  const handleSlotStatusToggle = async (slotId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE';
    try {
      await api.updateSlotStatus(slotId, nextStatus);
      fetchProviderData();
    } catch (err: any) {
      alert(err.message || 'Failed to update slot');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const facilities = data?.facilities || [];
  const activeBookings = data?.activeBookings || [];

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-indigo-100 text-indigo-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                Parking Provider Terminal
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-semibold text-emerald-600 flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-1" />
                Live SSE Connected
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              {user?.name}'s Operations Console
            </h1>
            <p className="text-xs text-slate-500">Live facility inventory, check-in flows, and financial reporting</p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/api/provider/export-csv"
              download
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </a>
            <button
              onClick={() => setShowCreateModal(true)}
              className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Facility</span>
            </button>
          </div>
        </div>

        {/* Live Operational Metrics KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Occupancy Rate</span>
              <Car className="w-5 h-5 text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {stats.occupiedSlots || 0} / {stats.totalSlots || 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              <strong className="text-emerald-600 font-bold">{stats.availableSlots || 0} spaces</strong> currently free
            </p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Today's Revenue</span>
              <DollarSign className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">₹{(stats.todayRevenue || 0).toFixed(2)}</div>
            <p className="text-xs text-slate-500 mt-1">All-time: ₹{(stats.totalRevenue || 0).toFixed(2)}</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Today's Check-Ins</span>
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.todayCheckIns || 0}</div>
            <p className="text-xs text-slate-500 mt-1">Checkouts: {stats.todayCheckOuts || 0}</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Vehicles Inside</span>
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-700">{stats.currentVehiclesInside || 0}</div>
            <p className="text-xs text-slate-500 mt-1">{stats.reservedSlots || 0} arriving soon</p>
          </div>
        </div>

        {/* Facility Selector & Live Bay Visualizer */}
        {facilities.length > 0 && selectedFacility && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
                  Active Facility Selection
                </span>
                <h2 className="text-xl font-black text-slate-900">{selectedFacility.name}</h2>
                <p className="text-xs text-slate-500">{selectedFacility.address}</p>
              </div>

              {facilities.length > 1 && (
                <div className="flex gap-2">
                  {facilities.map((f: any) => (
                    <button
                      key={f.id}
                      onClick={() => setSelectedFacility(f)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors ${
                        selectedFacility.id === f.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {f.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bay Visualizer */}
            <BayVisualizer
              slots={selectedFacility.slots || []}
              totalCapacity={selectedFacility.totalCapacity}
              availableCapacity={selectedFacility.availableCapacity}
              modelType={selectedFacility.modelType}
              interactive={false}
            />

            {/* Quick Slot Maintenance Manager */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Slot Maintenance Management
              </h4>
              <p className="text-xs text-slate-500 mb-3">Click any bay below to toggle Maintenance hold:</p>
              <div className="flex flex-wrap gap-2">
                {selectedFacility.slots?.slice(0, 16).map((slot: ParkingSlot) => (
                  <button
                    key={slot.id}
                    onClick={() => handleSlotStatusToggle(slot.id, slot.operationalStatus)}
                    className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg border transition-all ${
                      slot.operationalStatus === 'MAINTENANCE'
                        ? 'bg-rose-100 border-rose-300 text-rose-800'
                        : slot.operationalStatus === 'AVAILABLE'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-slate-100 border-slate-200 text-slate-500'
                    }`}
                  >
                    {slot.slotNumber} ({slot.operationalStatus.slice(0, 4)})
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Vehicles & Bookings Manifest */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-slate-900 text-base">Current Bookings & Vehicles Inside</h3>
            <span className="text-xs text-slate-500">{activeBookings.length} total active</span>
          </div>

          {activeBookings.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No vehicles currently active or reserved.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Ref & Ticket</th>
                    <th className="py-2.5 px-3">Driver</th>
                    <th className="py-2.5 px-3">Facility & Bay</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Start Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeBookings.map((b: any) => (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-slate-900 block">{b.bookingRef}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{b.ticket?.ticketNumber}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-800 block">{b.user?.name}</span>
                        <span className="text-[11px] text-slate-500">{b.user?.phone}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-medium text-slate-800 block">{b.facility?.name}</span>
                        <span className="font-bold text-emerald-700">Bay {b.assignedSlot?.slotNumber || 'General'}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            b.status === 'CHECKED_IN' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Facility Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="font-black text-slate-900 text-lg">Add New Parking Facility</h3>
            <form onSubmit={handleCreateFacility} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Facility Name</label>
                <input
                  type="text"
                  required
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  placeholder="e.g. Whitefield Tech Zone Multi-Level Parking"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={newFacAddress}
                  onChange={(e) => setNewFacAddress(e.target.value)}
                  placeholder="ITPB Main Road, Whitefield"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={newFacCity}
                    onChange={(e) => setNewFacCity(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    required
                    value={newFacPhone}
                    onChange={(e) => setNewFacPhone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newFacLat}
                    onChange={(e) => setNewFacLat(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newFacLng}
                    onChange={(e) => setNewFacLng(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Total Bays</label>
                  <input
                    type="number"
                    required
                    value={newFacCapacity}
                    onChange={(e) => setNewFacCapacity(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Hourly Rate (₹)</label>
                  <input
                    type="number"
                    required
                    value={newFacRate}
                    onChange={(e) => setNewFacRate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFac}
                  className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-xl shadow-sm"
                >
                  {submittingFac ? 'Creating...' : 'Register Facility'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
