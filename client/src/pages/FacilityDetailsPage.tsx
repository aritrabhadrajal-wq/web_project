import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { sseClient } from '../services/sse';
import { ParkingFacility, ParkingSlot } from '../types';
import { BayVisualizer } from '../components/parking/BayVisualizer';
import { BookingModal } from '../components/booking/BookingModal';
import { SmartMap } from '../components/maps/SmartMap';
import {
  MapPin,
  Star,
  Phone,
  Clock,
  ShieldCheck,
  Warehouse,
  Zap,
  CheckCircle2,
  Calendar,
  ArrowLeft,
  ChevronRight,
  AlertCircle,
  Car,
  Bike,
  Sparkles,
} from 'lucide-react';

interface FacilityDetailsPageProps {
  onOpenAuthModal: (mode: 'login' | 'register') => void;
}

export const FacilityDetailsPage: React.FC<FacilityDetailsPageProps> = ({ onOpenAuthModal }) => {
  const { id } = useParams<{ id: string }>();
  const [facility, setFacility] = useState<any | null>(null);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const fetchFacilityDetails = async () => {
    if (!id) return;
    try {
      const res = await api.getFacility(id);
      if (res.success && res.data) {
        setFacility(res.data);
        setSlots(res.data.slots || []);
      }
    } catch (err: any) {
      setError(err.message || 'Facility not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilityDetails();
  }, [id]);

  // Real-time SSE synchronization for this specific facility
  useEffect(() => {
    if (!id) return;

    const unsubSlot = sseClient.subscribe('slot_status_changed', (data: any) => {
      if (data.facilityId === id) {
        setSlots((prev) =>
          prev.map((s) => (s.id === data.slotId ? { ...s, operationalStatus: data.newStatus } : s))
        );
        setFacility((prev: any) =>
          prev ? { ...prev, availableCapacity: data.availableCapacity ?? prev.availableCapacity } : null
        );
      }
    });

    const unsubAvailability = sseClient.subscribe('availability_updated', (data: any) => {
      if (data.facilityId === id) {
        setFacility((prev: any) =>
          prev ? { ...prev, availableCapacity: data.availableCapacity ?? prev.availableCapacity } : null
        );
        if (data.slotId && data.status) {
          setSlots((prev) =>
            prev.map((s) => (s.id === data.slotId ? { ...s, operationalStatus: data.status } : s))
          );
        }
      }
    });

    const unsubCheckIn = sseClient.subscribe('checkin_completed', (data: any) => {
      if (data.facilityId === id) {
        setSlots((prev) =>
          prev.map((s) => (s.id === data.slotId ? { ...s, operationalStatus: 'OCCUPIED' } : s))
        );
        setFacility((prev: any) =>
          prev ? { ...prev, availableCapacity: data.availableCapacity ?? prev.availableCapacity } : null
        );
      }
    });

    const unsubCheckOut = sseClient.subscribe('checkout_completed', (data: any) => {
      if (data.facilityId === id) {
        setSlots((prev) =>
          prev.map((s) => (s.id === data.slotId ? { ...s, operationalStatus: 'AVAILABLE' } : s))
        );
        setFacility((prev: any) =>
          prev ? { ...prev, availableCapacity: data.availableCapacity ?? prev.availableCapacity } : null
        );
      }
    });

    return () => {
      unsubSlot();
      unsubAvailability();
      unsubCheckIn();
      unsubCheckOut();
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-slate-200 animate-pulse mb-8" />
        <div className="h-40 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !facility) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="font-extrabold text-slate-900 text-lg">Facility Not Found</h3>
        <p className="text-xs text-slate-500">{error || 'The requested facility does not exist.'}</p>
        <Link
          to="/find"
          className="inline-block px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl"
        >
          Back to Parking Discovery
        </Link>
      </div>
    );
  }

  const images = facility.images || [];
  const primaryImg = images[selectedImageIndex]?.url || 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80';
  const isAvailable = facility.availableCapacity > 0;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Top Breadcrumb */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs">
          <Link
            to="/find"
            className="flex items-center space-x-1.5 font-bold text-slate-600 hover:text-emerald-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Discovery</span>
          </Link>

          <span className="text-slate-400 font-mono text-[11px]">
            Coords: {facility.latitude.toFixed(4)}, {facility.longitude.toFixed(4)}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Gallery & Hero Title */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Main Photo Gallery */}
          <div className="lg:col-span-2 space-y-3">
            <div className="relative h-80 sm:h-96 rounded-3xl overflow-hidden bg-slate-900 shadow-md">
              <img
                src={primaryImg}
                alt={facility.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20" />

              <div className="absolute top-4 left-4">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold tracking-tight shadow-md backdrop-blur-md ${
                    isAvailable
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full mr-1.5 ${isAvailable ? 'bg-emerald-300 animate-pulse' : 'bg-rose-200'}`} />
                  {isAvailable ? `${facility.availableCapacity} / ${facility.totalCapacity} Slots Open` : 'Full'}
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 text-white">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-1">
                  {facility.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-200 flex items-center">
                  <MapPin className="w-4 h-4 mr-1 text-emerald-400 shrink-0" />
                  <span>{facility.address}, {facility.city}, {facility.state}</span>
                </p>
              </div>
            </div>

            {/* Thumbnail selector */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img: any, idx: number) => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                      selectedImageIndex === idx
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Booking Box Sidebar */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-card flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[11px] text-slate-500 font-semibold block">Hourly Charge</span>
                  <div className="flex items-baseline">
                    <span className="text-3xl font-black text-slate-900">₹{facility.hourlyRate}</span>
                    <span className="text-xs text-slate-500 ml-1">/ hour</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 font-semibold block">Daily Cap</span>
                  <span className="text-lg font-bold text-slate-700">₹{facility.dailyRate}</span>
                </div>
              </div>

              {/* Caretaker Info */}
              <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Operating Hours</span>
                  <span className="font-bold text-slate-800 flex items-center">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                    {facility.operatingHours}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Caretaker Gate Assistance</span>
                  <a
                    href={`tel:${facility.contactPhone}`}
                    className="font-bold text-emerald-700 hover:underline flex items-center"
                  >
                    <Phone className="w-3.5 h-3.5 mr-1" />
                    {facility.contactPhone}
                  </a>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Grace Period</span>
                  <span className="font-semibold text-slate-700">15 minutes on exit</span>
                </div>
              </div>

              {/* Selected Slot Indicator */}
              {selectedSlot && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-900">
                    Selected Bay: <strong className="text-sm font-black">{selectedSlot.slotNumber}</strong>
                  </span>
                  <button
                    onClick={() => setSelectedSlot(null)}
                    className="text-[11px] text-emerald-700 underline font-semibold"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={() => setBookingModalOpen(true)}
                disabled={!isAvailable}
                className="w-full py-4 px-6 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-extrabold text-base rounded-2xl shadow-lg shadow-emerald-600/30 transition-transform hover:scale-[1.01] flex items-center justify-center space-x-2"
              >
                <span>Reserve Space Now</span>
                <ChevronRight className="w-5 h-5" />
              </button>
              <p className="text-[11px] text-slate-400 text-center mt-2">
                Instant digital ticket with QR code • Free cancellation before entry
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Bay Layout */}
        <div className="mb-8">
          <BayVisualizer
            slots={slots}
            selectedSlotId={selectedSlot?.id}
            onSlotSelect={(slot) => {
              setSelectedSlot(slot);
              setBookingModalOpen(true);
            }}
            totalCapacity={facility.totalCapacity}
            availableCapacity={facility.availableCapacity}
            modelType={facility.modelType}
          />
        </div>

        {/* Pricing Table by Vehicle Category */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm mb-8">
          <h3 className="font-extrabold text-slate-900 text-base mb-4">
            Authorized Rates by Vehicle Category
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {facility.pricingRules?.map((rule: any) => (
              <div
                key={rule.id}
                className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-center space-y-1"
              >
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  {rule.vehicleCategory}
                </span>
                <div className="text-lg font-black text-slate-900">₹{rule.hourlyRate}</div>
                <div className="text-[10px] text-slate-500">/hr (₹{rule.dailyRate}/day)</div>
              </div>
            ))}
          </div>
        </div>

        {/* Amenities & Parking Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Amenities */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-extrabold text-slate-900 text-base mb-4">Facility Amenities</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {facility.amenitiesList?.map((amenity: string, i: number) => (
                <div key={i} className="flex items-center space-x-2 text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rules & Policies */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3 text-xs text-slate-600">
            <h3 className="font-extrabold text-slate-900 text-base mb-2">Parking Rules & Guidance</h3>
            <p>• Display or scan your digital QR code upon vehicle entry and exit.</p>
            <p>• Park strictly within your allocated bay markings.</p>
            <p>• 15-minute departure grace period after booked session expiry.</p>
            <p>• Overtime beyond grace period is billed automatically at standard facility rates.</p>
          </div>
        </div>

        {/* Customer Reviews & Ratings */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Customer Reviews</h3>
              <p className="text-xs text-slate-500">Verified driver feedback from completed bookings</p>
            </div>
            <div className="flex items-center space-x-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span className="text-sm font-extrabold text-amber-900">{facility.avgRating}</span>
              <span className="text-xs text-amber-700">({facility.reviewCount} Reviews)</span>
            </div>
          </div>

          {facility.reviews && facility.reviews.length > 0 ? (
            <div className="space-y-4">
              {facility.reviews.map((review: any) => (
                <div key={review.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                        {review.user?.name?.charAt(0) || 'D'}
                      </div>
                      <span className="text-xs font-bold text-slate-800">{review.user?.name}</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                        Verified Driver
                      </span>
                    </div>
                    <div className="flex items-center text-amber-500">
                      {[...Array(review.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{review.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No reviews yet for this facility.</p>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {bookingModalOpen && (
        <BookingModal
          facility={facility}
          initialSlotId={selectedSlot?.id}
          isOpen={true}
          onClose={() => setBookingModalOpen(false)}
          onBookingSuccess={() => {
            fetchFacilityDetails();
          }}
          onOpenAuthModal={() => onOpenAuthModal('login')}
        />
      )}
    </div>
  );
};
