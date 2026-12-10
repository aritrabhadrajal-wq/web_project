import React from 'react';
import { ParkingFacility } from '../../types';
import { Navigation, Clock, Phone, MapPin, ArrowRight } from 'lucide-react';

interface DirectionsPanelProps {
  facility: ParkingFacility;
  userCoords?: [number, number];
  onBookClick: (facility: ParkingFacility) => void;
  onClose?: () => void;
}

export const DirectionsPanel: React.FC<DirectionsPanelProps> = ({
  facility,
  userCoords,
  onBookClick,
  onClose,
}) => {
  const dist = facility.distanceKm;
  const driveMinutes = dist !== null && dist !== undefined
    ? Math.max(1, Math.round(dist * 2.8))
    : null;
  const directionsUrl = new URL('https://www.google.com/maps/dir/');
  directionsUrl.searchParams.set('api', '1');
  directionsUrl.searchParams.set('destination', `${facility.latitude},${facility.longitude}`);
  directionsUrl.searchParams.set('travelmode', 'driving');
  if (userCoords) {
    directionsUrl.searchParams.set('origin', `${userCoords[0]},${userCoords[1]}`);
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
              {facility.availableCapacity} Bays Available
            </span>
            <span className="text-xs text-slate-500 font-medium">{facility.operatingHours}</span>
          </div>
          <h3 className="font-extrabold text-slate-900 text-lg leading-tight">{facility.name}</h3>
          <p className="text-xs text-slate-500 flex items-center mt-1">
            <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
            <span className="truncate">{facility.address}</span>
          </p>
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 mb-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span className="flex items-center space-x-1.5 text-emerald-700 font-bold">
            <Navigation className="w-4 h-4 text-emerald-600" />
            <span>Directions to parking</span>
          </span>
          {driveMinutes !== null && (
            <span className="flex items-center space-x-1 text-slate-900 font-extrabold">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>~{driveMinutes} mins · {dist} km</span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            {userCoords
              ? 'Route starts from your current location.'
              : 'Use your location to see how far away this facility is.'}
          </p>
          <a
            href={directionsUrl.toString()}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-50 transition-colors"
          >
            Open in Maps
          </a>
        </div>
      </div>

      {/* Pricing & Caretaker Phone */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
          <span className="text-[11px] text-slate-500 block">Rate</span>
          <span className="text-lg font-black text-slate-900">₹{facility.hourlyRate}</span>
          <span className="text-[11px] text-slate-500"> / hour (₹{facility.dailyRate}/day)</span>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
          <span className="text-[11px] text-slate-500 block">Caretaker Assistance</span>
          <a
            href={`tel:${facility.contactPhone}`}
            className="text-xs font-bold text-emerald-700 flex items-center mt-1 hover:underline"
          >
            <Phone className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            <span>{facility.contactPhone}</span>
          </a>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex space-x-2">
        <button
          onClick={() => onBookClick(facility)}
          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center space-x-2 hover:scale-[1.01]"
        >
          <span>Reserve Space & Get Ticket</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
