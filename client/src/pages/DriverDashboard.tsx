import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { sseClient } from '../services/sse';
import { Booking, Vehicle, VehicleCategory, AppNotification } from '../types';
import { TicketModal } from '../components/ticket/TicketModal';
import {
  Car,
  QrCode,
  Clock,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  Bell,
  Star,
  FileText,
  AlertCircle,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

export const DriverDashboard: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [pastBookings, setPastBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected booking for QR Ticket modal
  const [ticketModalBooking, setTicketModalBooking] = useState<Booking | null>(null);

  // Add Vehicle Form state
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newPlate, setNewPlate] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newType, setNewType] = useState<VehicleCategory>('CAR');

  // Review Form Modal
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await api.getDriverOverview();
      if (res.success && res.data) {
        setActiveBookings(res.data.activeBookings || []);
        setPastBookings(res.data.pastBookings || []);
        setVehicles(res.data.vehicles || []);
        setNotifications(res.data.notifications || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Real-time synchronization
  useEffect(() => {
    const unsub = sseClient.subscribe('booking_status_updated', () => {
      fetchDashboardData();
    });
    return () => unsub();
  }, []);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlate.trim()) return;

    try {
      const res = await api.addVehicle({
        licensePlate: newPlate,
        model: newModel,
        vehicleType: newType,
        isDefault: vehicles.length === 0,
      });
      if (res.success) {
        setNewPlate('');
        setNewModel('');
        setShowAddVehicle(false);
        fetchDashboardData();
        refreshProfile();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add vehicle');
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    if (!confirm('Are you sure you want to remove this vehicle?')) return;
    try {
      await api.deleteVehicle(id);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'Failed to remove vehicle');
    }
  };

  const handleCancelBooking = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this reservation? The slot will be released.')) return;
    try {
      await api.cancelBooking(id);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'Cancellation failed');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    setReviewSubmitting(true);
    try {
      await api.createReview({
        facilityId: reviewBooking.facilityId,
        bookingId: reviewBooking.id,
        rating: reviewRating,
        comment: reviewComment,
      });
      alert('Thank you! Your verified review has been submitted.');
      setReviewBooking(null);
      setReviewComment('');
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 rounded-3xl bg-slate-200 animate-pulse mb-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-extrabold text-2xl shadow-md shadow-emerald-500/20">
              {user?.name?.charAt(0) || 'D'}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">{user?.name}</h1>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  Driver Member
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{user?.email} • {user?.phone || '+91 98765 43210'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-50 border border-slate-200 px-4 py-2 rounded-2xl text-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Active Passes</span>
              <span className="text-xl font-black text-slate-900">{activeBookings.length}</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 px-4 py-2 rounded-2xl text-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">My Vehicles</span>
              <span className="text-xl font-black text-slate-900">{vehicles.length}</span>
            </div>
          </div>
        </div>

        {/* Active Digital Passes & QR Tickets */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center space-x-2">
              <QrCode className="w-5 h-5 text-emerald-600" />
              <span>Active Passes & Tickets</span>
            </h2>
            <span className="text-xs text-slate-500">Live operational status</span>
          </div>

          {activeBookings.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
              <Car className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">No Active Parking Passes</h4>
              <p className="text-xs text-slate-500">Book an available space near your destination to get an instant entry ticket.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeBookings.map((b) => (
                <div
                  key={b.id}
                  className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-emerald-400 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          b.status === 'CHECKED_IN'
                            ? 'bg-rose-100 text-rose-800 animate-pulse'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {b.status === 'CHECKED_IN' ? '● Vehicle Inside (Checked In)' : 'Ready for Entry'}
                      </span>
                      <h3 className="font-extrabold text-slate-900 text-base mt-2">{b.facility?.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center mt-0.5">
                        <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                        <span>{b.facility?.address}</span>
                      </p>
                    </div>

                    <span className="font-black text-sm px-3 py-1 rounded-xl bg-slate-900 text-white">
                      Bay {b.assignedSlot?.slotNumber || 'General'}
                    </span>
                  </div>

                  {/* Pass Meta */}
                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Vehicle</span>
                      <span className="font-mono font-bold text-slate-800">{b.vehiclePlate || 'Car'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Valid Until</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(b.expectedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setTicketModalBooking(b)}
                      className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center justify-center space-x-1.5"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>View QR Entry Pass</span>
                    </button>
                    {b.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleCancelBooking(b.id)}
                        className="py-2.5 px-3 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-semibold text-xs rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Registered Vehicles Management */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center space-x-2">
                <Car className="w-5 h-5 text-indigo-600" />
                <span>My Registered Vehicles</span>
              </h2>
              <p className="text-xs text-slate-500">Save plates for 1-click reservations</p>
            </div>
            <button
              onClick={() => setShowAddVehicle(!showAddVehicle)}
              className="py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center space-x-1"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vehicle</span>
            </button>
          </div>

          {/* Add Vehicle Inline Form */}
          {showAddVehicle && (
            <form onSubmit={handleAddVehicle} className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Register New Vehicle</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Plate (e.g. KA 01 EQ 1234)"
                  value={newPlate}
                  onChange={(e) => setNewPlate(e.target.value)}
                  className="px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl font-mono uppercase"
                />
                <input
                  type="text"
                  placeholder="Make / Model (e.g. Honda City)"
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  className="px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as VehicleCategory)}
                  className="px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="CAR">Car</option>
                  <option value="SUV">SUV</option>
                  <option value="MOTORCYCLE">Motorcycle</option>
                  <option value="SCOOTER">Scooter</option>
                  <option value="VAN">Van</option>
                  <option value="TRUCK">Truck</option>
                </select>
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddVehicle(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          )}

          {/* Vehicle List */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between"
              >
                <div>
                  <span className="font-mono font-extrabold text-sm text-slate-900 block">{v.licensePlate}</span>
                  <span className="text-xs text-slate-500">{v.model || v.vehicleType}</span>
                </div>
                <button
                  onClick={() => handleDeleteVehicle(v.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  title="Remove vehicle"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Booking History & Receipts */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center space-x-2">
                <Clock className="w-5 h-5 text-slate-600" />
                <span>Booking History & Receipts</span>
              </h2>
              <p className="text-xs text-slate-500">Completed and past parking sessions</p>
            </div>
          </div>

          {pastBookings.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No past sessions on record yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pastBookings.map((b) => (
                <div key={b.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 text-sm">{b.facility?.name}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          b.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <p className="text-slate-500 mt-0.5">
                      {new Date(b.startTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} • {b.vehiclePlate} • Total: ₹{b.totalAmount.toFixed(2)}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    {b.status === 'COMPLETED' && !b.reviews?.length && (
                      <button
                        onClick={() => setReviewBooking(b)}
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl font-bold text-xs flex items-center space-x-1"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                        <span>Leave Review</span>
                      </button>
                    )}
                    <button
                      onClick={() => setTicketModalBooking(b)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                    >
                      Receipt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Submission Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="font-black text-slate-900 text-lg">Leave Verified Review</h3>
            <p className="text-xs text-slate-500">
              Share your parking experience at <strong>{reviewBooking.facility?.name}</strong>.
            </p>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Rating</label>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 text-amber-500 hover:scale-110 transition-transform"
                    >
                      <Star className={`w-6 h-6 ${star <= reviewRating ? 'fill-amber-500' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Comments</label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the entrance access, security, and cleanliness?"
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  {reviewSubmitting ? 'Posting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Modal */}
      {ticketModalBooking && (
        <TicketModal
          booking={ticketModalBooking}
          isOpen={true}
          onClose={() => setTicketModalBooking(null)}
        />
      )}
    </div>
  );
};
