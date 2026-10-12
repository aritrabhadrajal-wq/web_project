import React from 'react';
import { Link } from 'react-router-dom';
import { ParkingFacility } from '../../types';
import { Star, MapPin, Navigation, Zap, Shield, Warehouse, CheckCircle2 } from 'lucide-react';

interface ParkingCardProps {
  facility: ParkingFacility;
  isSelected?: boolean;
  onSelect?: (facility: ParkingFacility) => void;
  onBookNow?: (facility: ParkingFacility) => void;
}

export const ParkingCard: React.FC<ParkingCardProps> = ({
  facility,
  isSelected,
  onSelect,
  onBookNow,
}) => {
  const isAvailable = facility.availableCapacity > 0;
  const primaryImg = facility.images?.[0]?.url || 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=800&q=80';

  return (
    <div
      onClick={() => onSelect?.(facility)}
      className={`group bg-white rounded-2xl border transition-all duration-200 overflow-hidden cursor-pointer flex flex-col ${
        isSelected
          ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg'
          : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
      }`}
    >
      {/* Facility Image with Live Status Badge */}
      <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
        <img
          src={primaryImg}
          alt={facility.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-black/20" />

        {/* Live Slot Counter Pill */}
        <div className="absolute top-3 left-3">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tracking-tight shadow-md backdrop-blur-md ${
              isAvailable
                ? 'bg-emerald-600/90 text-white border border-emerald-400/40'
                : 'bg-rose-600/90 text-white border border-rose-400/40'
            }`}
          >
            <span className={`w-2 h-2 rounded-full mr-1.5 ${isAvailable ? 'bg-emerald-300 animate-pulse' : 'bg-rose-200'}`} />
            {isAvailable ? `${facility.availableCapacity} / ${facility.totalCapacity} Slots Available` : 'Fully Occupied'}
          </span>
        </div>

        {/* Covered / Model pill */}
        <div className="absolute top-3 right-3 flex space-x-1">
          {facility.coveredParking && (
            <span className="bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center space-x-1">
              <Warehouse className="w-3 h-3 text-emerald-400" />
              <span>Covered</span>
            </span>
          )}
        </div>

        {/* Bottom image overlay stats */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
          <div className="flex items-center space-x-1.5 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md text-xs font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{facility.rating}</span>
            <span className="text-slate-300 text-[10px]">({facility.reviewCount || 12})</span>
          </div>

          {facility.distanceKm !== null && facility.distanceKm !== undefined && (
            <div className="flex items-center space-x-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md text-xs font-semibold text-emerald-300">
              <Navigation className="w-3 h-3" />
              <span>{facility.distanceKm} km</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-extrabold text-slate-900 text-base leading-snug group-hover:text-emerald-700 transition-colors line-clamp-1 mb-1">
            {facility.name}
          </h3>

          <p className="text-xs text-slate-500 flex items-center line-clamp-1 mb-3">
            <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
            <span>{facility.address}, {facility.city}</span>
          </p>

          {/* Amenities tags */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {facility.amenities.slice(0, 3).map((amenity, i) => (
              <span
                key={i}
                className="bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded-md border border-slate-200/60"
              >
                {amenity}
              </span>
            ))}
            {facility.amenities.length > 3 && (
              <span className="text-slate-400 text-[10px] font-medium self-center">
                +{facility.amenities.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Pricing & CTA */}
        <div className="border-t border-slate-100 pt-3 flex items-center justify-between mt-auto">
          <div>
            <div className="flex items-baseline">
              <span className="text-lg font-black text-slate-900">₹{facility.hourlyRate}</span>
              <span className="text-xs text-slate-500 font-medium ml-1">/ hour</span>
            </div>
            <span className="text-[10px] text-slate-400">Daily cap: ₹{facility.dailyRate}</span>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              to={`/parking/${facility.id}`}
              onClick={(e) => e.stopPropagation()}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Details
            </Link>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onBookNow?.(facility);
              }}
              disabled={!isAvailable}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all shadow-sm ${
                isAvailable
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isAvailable ? 'Book Space' : 'Full'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
