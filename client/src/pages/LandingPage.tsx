import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { ParkingFacility } from '../types';
import { ParkingCard } from '../components/parking/ParkingCard';
import {
  Search,
  MapPin,
  ShieldCheck,
  Zap,
  Clock,
  QrCode,
  ArrowRight,
  Car,
  Compass,
  Star,
  CheckCircle,
  Building2,
  ChevronRight,
  LocateFixed,
} from 'lucide-react';
import { getCurrentLocation } from '../services/geolocation';

interface LandingPageProps {
  onOpenAuthModal: (mode: 'login' | 'register') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuthModal }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredFacilities, setFeaturedFacilities] = useState<ParkingFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.searchFacilities({ radius: 100 })
      .then((res) => {
        if (res.success) {
          setFeaturedFacilities(res.data.slice(0, 3));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/find?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    setLocationError('');
    try {
      const [lat, lng] = await getCurrentLocation();
      navigate(`/find?lat=${lat}&lng=${lng}`);
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'We could not get your location. Please try again.');
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-16 pb-24 lg:pt-24 lg:pb-32">
        {/* Glow & Grid Accents */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(16,185,129,0.15),transparent_45%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,rgba(14,165,233,0.1),transparent_45%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            {/* Tagline Badge */}
            <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-1.5 rounded-full text-xs font-semibold text-emerald-400 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Real-Time Smart Parking Discovery & Management</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Never Circle for <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">Parking</span> Again.
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Find, reserve, and navigate to verified parking spaces in seconds. Contactless entry with instant digital QR passes and real-time live bay availability.
            </p>

            {/* Destination Search Box */}
            <div className="pt-4 max-w-2xl mx-auto">
              <form
                onSubmit={handleSearchSubmit}
                className="bg-white p-2 sm:p-2.5 rounded-2xl shadow-2xl flex flex-col sm:flex-row items-center gap-2 border border-slate-100"
              >
                <div className="relative flex-1 w-full flex items-center pl-3">
                  <MapPin className="w-5 h-5 text-emerald-600 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter locality, landmark, or destination (e.g. Indiranagar, MG Road, BKC)..."
                    className="w-full px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex w-full sm:w-auto items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating}
                    title="Use your current location to find nearby parking"
                    className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap inline-flex items-center gap-1.5"
                  >
                    <LocateFixed className="w-4 h-4" />
                    {isLocating ? 'Finding you…' : 'Use my location'}
                  </button>

                  <button
                    type="submit"
                    className="flex-1 sm:flex-none px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2"
                  >
                    <Search className="w-4 h-4" />
                    <span>Find Parking</span>
                  </button>
                </div>
              </form>
              {locationError && (
                <p role="alert" className="mt-2 text-sm text-rose-300">
                  {locationError}
                </p>
              )}

              {/* Quick Popular Areas in Seed */}
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400 mt-4">
                <span>Popular Spots:</span>
                {['Indiranagar 100ft', 'Koramangala 4th Block', 'MG Road Metro', 'BKC Mumbai', 'Connaught Place'].map((area) => (
                  <button
                    key={area}
                    onClick={() => navigate(`/find?q=${encodeURIComponent(area)}`)}
                    className="text-slate-300 hover:text-emerald-400 underline decoration-slate-600 underline-offset-4 transition-colors"
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Value Metric Highlights */}
      <section className="bg-white border-y border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">100%</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">
                Verified Facilities
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600">&lt; 30s</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">
                Instant QR Ticket
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">0 mins</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">
                Zero Circling Time
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">24/7</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">
                Live SSE Availability
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Parking Facilities */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Available Right Now</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Featured Smart Parking Hubs
            </h2>
          </div>
          <Link
            to="/find"
            className="inline-flex items-center space-x-1.5 text-sm font-bold text-emerald-600 hover:text-emerald-700"
          >
            <span>Browse All Locations</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredFacilities.map((facility) => (
              <ParkingCard
                key={facility.id}
                facility={facility}
                onBookNow={() => navigate(`/parking/${facility.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* How SmartPark Works */}
      <section className="py-16 bg-slate-100/70 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              Seamless 4-Step Journey
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              How SmartPark Works
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              From finding a bay to driving out, enjoy a completely automated, stress-free parking workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Discover & Filter',
                desc: 'Locate nearby covered, EV-friendly parking spots on Google Maps with live available bay counters.',
                icon: Compass,
              },
              {
                step: '02',
                title: 'Reserve Instantly',
                desc: 'Select your vehicle type, bay number, and parking duration with transparent price breakdowns.',
                icon: Car,
              },
              {
                step: '03',
                title: 'Scan QR Pass',
                desc: 'Arrive at the gate and let the caretaker or barrier scan your secure cryptographic digital pass.',
                icon: QrCode,
              },
              {
                step: '04',
                title: 'Automated Checkout',
                desc: 'Depart seamlessly with automated duration calculation, receipts, and immediate bay release.',
                icon: CheckCircle,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative group hover:shadow-md transition-shadow"
                >
                  <div className="text-3xl font-black text-slate-200 group-hover:text-emerald-500/20 transition-colors mb-3">
                    {item.step}
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-1.5">{item.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Driver vs Owner Dual Value Proposition */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* For Drivers */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 sm:p-10 text-white relative overflow-hidden shadow-card">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="inline-flex items-center space-x-1.5 bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full mb-4">
              <Car className="w-3.5 h-3.5" />
              <span>For Drivers</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-4">
              Peace of Mind for Every Journey
            </h3>
            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300 mb-8">
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Guaranteed reserved spaces before leaving home</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Turn-by-turn driving directions straight to parking entrance</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Contactless UPI QR code payment with digital tax receipts</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Real-time bay occupancy status alerts</span>
              </li>
            </ul>
            <Link
              to="/find"
              className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-all"
            >
              <span>Explore Spaces</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* For Parking Providers */}
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-card relative overflow-hidden">
            <div className="inline-flex items-center space-x-1.5 bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full mb-4 border border-indigo-200">
              <Building2 className="w-3.5 h-3.5" />
              <span>For Facility Owners & Caretakers</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-4">
              Digitize Operations & Maximize Revenue
            </h3>
            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-600 mb-8">
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Automated real-time inventory synchronization across all channels</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Mobile caretaker terminal for rapid QR check-in and checkout</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Complete revenue protection, audit trails, and CSV reports</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Dynamic vehicle pricing, grace periods, and overtime calculation</span>
              </li>
            </ul>
            <button
              onClick={() => onOpenAuthModal('register')}
              className="inline-flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-all"
            >
              <span>List Your Facility</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* CTA Footer Banner */}
      <section className="bg-emerald-600 py-16 text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
            Ready to Experience Intelligent Parking?
          </h2>
          <p className="text-emerald-100 text-base max-w-xl mx-auto mb-8">
            Join thousands of smart drivers who never waste time circling for a parking bay.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/find"
              className="w-full sm:w-auto px-8 py-3.5 bg-white hover:bg-slate-50 text-slate-900 font-extrabold text-sm rounded-xl shadow-lg transition-transform hover:scale-105"
            >
              Find Parking Now
            </Link>
            <button
              onClick={() => onOpenAuthModal('register')}
              className="w-full sm:w-auto px-8 py-3.5 bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold text-sm rounded-xl border border-emerald-500 transition-colors"
            >
              Create Free Account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
