import React, { useState, useEffect } from 'react';
import { ParkingFacility, ParkingSlot, VehicleCategory } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import confetti from 'canvas-confetti';
import {
  X,
  Car,
  Bike,
  Truck,
  Bus,
  Clock,
  Calendar,
  CreditCard,
  QrCode,
  Banknote,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { TicketModal } from '../ticket/TicketModal';

interface BookingModalProps {
  facility: ParkingFacility;
  initialSlotId?: string;
  isOpen: boolean;
  onClose: () => void;
  onBookingSuccess?: () => void;
  onOpenAuthModal?: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  facility,
  initialSlotId,
  isOpen,
  onClose,
  onBookingSuccess,
  onOpenAuthModal,
}) => {
  const { user, isAuthenticated } = useAuth();

  const [vehicleType, setVehicleType] = useState<VehicleCategory>('CAR');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | undefined>(initialSlotId);
  const [durationHours, setDurationHours] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState<'UPI_QR' | 'ONLINE_GATEWAY' | 'CASH'>('UPI_QR');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<any | null>(null);

  useEffect(() => {
    if (initialSlotId) setSelectedSlotId(initialSlotId);
  }, [initialSlotId]);

  useEffect(() => {
    if (user?.vehicles && user.vehicles.length > 0) {
      const def = user.vehicles.find((v) => v.isDefault) || user.vehicles[0];
      setVehiclePlate(def.licensePlate);
      setVehicleType(def.vehicleType);
    }
  }, [user]);

  if (!isOpen) return null;

  // Rate calculations
  const rule = facility.pricingRules?.find((r) => r.vehicleCategory === vehicleType) || {
    hourlyRate: facility.hourlyRate,
    dailyRate: facility.dailyRate,
  };

  const isDaily = durationHours >= 24;
  const baseCost = isDaily ? rule.dailyRate * Math.ceil(durationHours / 24) : Math.min(rule.hourlyRate * durationHours, rule.dailyRate);
  const taxCost = Math.round(baseCost * 0.05 * 100) / 100;
  const totalCost = Math.round((baseCost + taxCost) * 100) / 100;

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAuthenticated) {
      onOpenAuthModal?.();
      return;
    }

    if (!vehiclePlate.trim()) {
      setError('Please provide your vehicle license plate number.');
      return;
    }

    setLoading(true);
    try {
      const startTime = new Date();
      const expectedEndTime = new Date(startTime.getTime() + durationHours * 60 * 60 * 1000);

      const res = await api.createBooking({
        facilityId: facility.id,
        vehicleType,
        vehiclePlate: vehiclePlate.toUpperCase().trim(),
        slotId: selectedSlotId,
        startTime: startTime.toISOString(),
        expectedEndTime: expectedEndTime.toISOString(),
        paymentMethod,
      });

      if (res.success && res.data) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
        setCreatedBooking(res.data);
        onBookingSuccess?.();
      }
    } catch (err: any) {
      setError(err.message || 'Booking reservation failed. Please check slot availability.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="relative bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="px-6 py-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                Instant Reservation
              </span>
              <h3 className="font-extrabold text-lg leading-tight truncate">{facility.name}</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmitBooking} className="p-6 space-y-5">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Vehicle Category */}
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Select Vehicle Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { type: 'CAR' as VehicleCategory, label: 'Car', icon: Car },
                  { type: 'SUV' as VehicleCategory, label: 'SUV', icon: Car },
                  { type: 'MOTORCYCLE' as VehicleCategory, label: 'Motorcycle', icon: Bike },
                ].map(({ type, label, icon: Icon }) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setVehicleType(type)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
                      vehicleType === type
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle Plate */}
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                Vehicle License Plate
              </label>
              <input
                type="text"
                required
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                placeholder="e.g. KA 03 MX 8492"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-900"
              />
            </div>

            {/* Duration Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Parking Duration
                </label>
                <span className="text-xs font-semibold text-emerald-700">
                  {durationHours} {durationHours === 1 ? 'Hour' : 'Hours'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 4, 8, 24].map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => setDurationHours(hours)}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                      durationHours === hours
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {hours === 24 ? '1 Day' : `${hours}h`}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Payment Option
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('UPI_QR')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center space-y-1 transition-all ${
                    paymentMethod === 'UPI_QR'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-emerald-600" />
                  <span>UPI QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('ONLINE_GATEWAY')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center space-y-1 transition-all ${
                    paymentMethod === 'ONLINE_GATEWAY'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span>Card / NetBanking</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center space-y-1 transition-all ${
                    paymentMethod === 'CASH'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="w-4 h-4 text-amber-600" />
                  <span>Pay At Gate</span>
                </button>
              </div>
            </div>

            {/* Price Summary Breakdown */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Parking Base Charge ({durationHours}h)</span>
                <span className="font-semibold text-slate-800">₹{baseCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Tax (5%)</span>
                <span className="font-semibold text-slate-800">₹{taxCost.toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline text-sm">
                <span className="font-extrabold text-slate-900">Total Due</span>
                <span className="font-black text-xl text-emerald-700">₹{totalCost.toFixed(2)}</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Confirm Reservation & Generate Ticket</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Ticket Modal once confirmed */}
      {createdBooking && (
        <TicketModal
          booking={createdBooking}
          isOpen={true}
          onClose={() => {
            setCreatedBooking(null);
            onClose();
          }}
        />
      )}
    </>
  );
};
