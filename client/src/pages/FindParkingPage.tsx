import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { sseClient } from '../services/sse';
import { ParkingFacility } from '../types';
import { SmartMap } from '../components/maps/SmartMap';
import { DirectionsPanel } from '../components/maps/DirectionsPanel';
import { ParkingCard } from '../components/parking/ParkingCard';
import { ParkingFilters, FilterState } from '../components/parking/ParkingFilters';
import { BookingModal } from '../components/booking/BookingModal';
 Updated upstream
import { Map, List, Compass, AlertCircle, RefreshCw, LocateFixed } from 'lucide-react';
import { getCurrentLocation } from '../services/geolocation';
import { Map, List, Compass, AlertCircle, RefreshCw, Navigation } from 'lucide-react';
 Stashed changes

interface FindParkingPageProps {
  onOpenAuthModal: (mode: 'login' | 'register') => void;
}

export const FindParkingPage: React.FC<FindParkingPageProps> = ({ onOpenAuthModal }) => {
  const [searchParams] = useSearchParams();

  // Filters State
  const [filters, setFilters] = useState<FilterState>({
    q: searchParams.get('q') || '',
    vehicleType: searchParams.get('vehicleType') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    covered: '',
    amenities: [],
    sortBy: 'nearest',
  });

  const [facilities, setFacilities] = useState<ParkingFacility[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<ParkingFacility | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [bookingFacility, setBookingFacility] = useState<ParkingFacility | null>(null);
  const [isTrackingLocation, setIsTrackingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Only treat coordinates provided by GPS or the URL as the user's location.
  const [userCoords, setUserCoords] = useState<[number, number] | null>(() => {
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    if (lat !== null && lng !== null) {
      const latitude = Number(lat);
      const longitude = Number(lng);
      if (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
      ) {
        return [latitude, longitude];
      }
    }
    return null;
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    setLocationError('');
    try {
      const coords = await getCurrentLocation();
      setSelectedFacility(null);
      setUserCoords(coords);
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'We could not get your location. Please try again.');
    } finally {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    if (!isTrackingLocation) return;

    if (!navigator.geolocation) {
      setLocationError('Location tracking is not supported by this browser.');
      setIsTrackingLocation(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setLocationError('');
        setUserCoords((previous) => {
          const latitudeDelta = (coords.latitude - previous[0]) * 111_000;
          const longitudeDelta =
            (coords.longitude - previous[1]) * 111_000 * Math.cos((previous[0] * Math.PI) / 180);
          return Math.hypot(latitudeDelta, longitudeDelta) < 50
            ? previous
            : [coords.latitude, coords.longitude];
        });
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied.'
            : 'Unable to get your location. Check your device settings and try again.'
        );
        setIsTrackingLocation(false);
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 10_000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isTrackingLocation]);

  // Fetch Facilities from API
  const fetchFacilities = async () => {
    setLoading(true);
    try {
      const res = await api.searchFacilities({
        q: filters.q,
        ...(userCoords ? { lat: userCoords[0], lng: userCoords[1] } : {}),
        vehicleType: filters.vehicleType,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        amenities: filters.amenities.join(','),
        sortBy: filters.sortBy,
      });

      if (res.success) {
        setFacilities(res.data);
        if (res.data.length > 0 && !selectedFacility) {
          setSelectedFacility(res.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to search facilities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilities();
  }, [filters, userCoords]);

  // Subscribe to real-time availability updates via SSE
  useEffect(() => {
    const unsubAvailability = sseClient.subscribe('availability_updated', (data: any) => {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === data.facilityId
            ? { ...f, availableCapacity: data.availableCapacity ?? f.availableCapacity }
            : f
        )
      );

      if (selectedFacility && selectedFacility.id === data.facilityId) {
        setSelectedFacility((prev) =>
          prev ? { ...prev, availableCapacity: data.availableCapacity ?? prev.availableCapacity } : null
        );
      }
    });

    const unsubCheckIn = sseClient.subscribe('checkin_completed', (data: any) => {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === data.facilityId
            ? { ...f, availableCapacity: data.availableCapacity ?? f.availableCapacity }
            : f
        )
      );
    });

    const unsubCheckOut = sseClient.subscribe('checkout_completed', (data: any) => {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === data.facilityId
            ? { ...f, availableCapacity: data.availableCapacity ?? f.availableCapacity }
            : f
        )
      );
    });

    return () => {
      unsubAvailability();
      unsubCheckIn();
      unsubCheckOut();
    };
  }, [selectedFacility]);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 flex flex-col">
      {/* Top Mobile View Toggle & Filter Banner */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-700">
            <Compass className="w-4 h-4 text-emerald-600" />
            <span>Smart Parking Radar</span>
            <span className="text-slate-400">•</span>
            <span className="text-emerald-700 font-bold">{facilities.length} Locations Active</span>
          </div>

<<<<<<< Updated upstream
          <div className="flex items-center gap-2">
            {userCoords && (
              <span className="hidden sm:inline text-xs font-medium text-emerald-700">
                Using your location
              </span>
            )}
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-60"
              aria-label={isLocating ? 'Finding your location' : 'Use my current location'}
            >
              {isLocating ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
              <span>{isLocating ? 'Finding you…' : userCoords ? 'Update location' : 'Use my location'}</span>
=======
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setLocationError('');
                setIsTrackingLocation((tracking) => !tracking);
              }}
              aria-pressed={isTrackingLocation}
              className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center gap-2 transition-colors ${
                isTrackingLocation
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Navigation className="w-4 h-4" />
              <span>{isTrackingLocation ? 'Stop tracking' : 'Track my location'}</span>
>>>>>>> Stashed changes
            </button>

            {/* Mobile Map / List Toggle */}
            <div className="flex sm:hidden items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1 transition-all ${
                  viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1 transition-all ${
                  viewMode === 'map' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Map className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
            </div>
          </div>
        </div>
        {locationError && (
<<<<<<< Updated upstream
          <p role="alert" className="max-w-7xl mx-auto mt-2 text-xs font-medium text-rose-700">
=======
          <p role="status" className="max-w-7xl mx-auto mt-2 text-xs text-rose-700">
>>>>>>> Stashed changes
            {locationError}
          </p>
        )}
      </div>

      {/* Main Split Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-6">
        {/* Left / Results Column */}
        <div
          className={`w-full lg:w-[48%] flex flex-col ${
            viewMode === 'map' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Filters Bar */}
          <ParkingFilters
            filters={filters}
            onChange={setFilters}
            totalResults={facilities.length}
          />

          {/* Directions Panel if facility is selected */}
          {selectedFacility && (
            <div className="mb-6">
              <DirectionsPanel
                facility={selectedFacility}
                userCoords={userCoords ?? undefined}
                onBookClick={(f) => setBookingFacility(f)}
              />
            </div>
          )}

          {/* Results List */}
          <div className="space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-44 rounded-2xl bg-slate-200 animate-pulse" />
                ))}
              </div>
            ) : facilities.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-slate-400 mx-auto" />
                <h4 className="font-bold text-slate-800 text-base">No Parking Spaces Found</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try broadening your price or distance filters, or search for another landmark like Indiranagar, MG Road, or BKC.
                </p>
                <button
                  onClick={() =>
                    setFilters({
                      q: '',
                      vehicleType: '',
                      minPrice: '',
                      maxPrice: '',
                      covered: '',
                      amenities: [],
                      sortBy: 'nearest',
                    })
                  }
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              facilities.map((facility) => (
                <ParkingCard
                  key={facility.id}
                  facility={facility}
                  isSelected={selectedFacility?.id === facility.id}
                  onSelect={(f) => setSelectedFacility(f)}
                  onBookNow={(f) => setBookingFacility(f)}
                />
              ))
            )}
          </div>
        </div>

        {/* Right / Interactive Map Column */}
        <div
          className={`w-full lg:w-[52%] lg:sticky lg:top-24 h-[550px] lg:h-[calc(100vh-140px)] ${
            viewMode === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <SmartMap
            facilities={facilities}
            selectedFacility={selectedFacility}
            onSelectFacility={(f) => setSelectedFacility(f)}
<<<<<<< Updated upstream
            userCoords={userCoords ?? undefined}
=======
            userCoords={userCoords}
            isTrackingLocation={isTrackingLocation}
>>>>>>> Stashed changes
          />
        </div>
      </div>

      {/* Booking Modal */}
      {bookingFacility && (
        <BookingModal
          facility={bookingFacility}
          isOpen={true}
          onClose={() => setBookingFacility(null)}
          onBookingSuccess={() => {
            fetchFacilities();
          }}
          onOpenAuthModal={() => onOpenAuthModal('login')}
        />
      )}
    </div>
  );
};
