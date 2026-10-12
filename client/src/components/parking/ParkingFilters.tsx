import React from 'react';
import { VehicleCategory } from '../../types';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Car,
  Bike,
  Truck,
  Bus,
  ArrowUpDown,
  Zap,
  Shield,
  Warehouse,
} from 'lucide-react';

export interface FilterState {
  q: string;
  vehicleType: string;
  minPrice: string;
  maxPrice: string;
  covered: string;
  amenities: string[];
  sortBy: string;
}

interface ParkingFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  totalResults: number;
}

export const ParkingFilters: React.FC<ParkingFiltersProps> = ({
  filters,
  onChange,
  totalResults,
}) => {
  const vehicleOptions = [
    { label: 'All Vehicles', value: '' },
    { label: 'Car', value: 'CAR', icon: Car },
    { label: 'SUV', value: 'SUV', icon: Car },
    { label: 'Motorcycle', value: 'MOTORCYCLE', icon: Bike },
    { label: 'Scooter', value: 'SCOOTER', icon: Bike },
    { label: 'Van', value: 'VAN', icon: Bus },
    { label: 'Truck', value: 'TRUCK', icon: Truck },
  ];

  const sortOptions = [
    { label: 'Nearest First', value: 'nearest' },
    { label: 'Lowest Price', value: 'price_asc' },
    { label: 'Highest Price', value: 'price_desc' },
    { label: 'Highest Rated', value: 'rating_desc' },
    { label: 'Most Available Bays', value: 'slots_desc' },
  ];

  const amenityOptions = [
    { label: 'EV Fast Charging', value: 'EV Charging' },
    { label: '24/7 Guard', value: 'Security Guard' },
    { label: 'CCTV Surveillance', value: 'CCTV' },
    { label: 'Covered Bays', value: 'Covered' },
  ];

  const handleAmenityToggle = (amenity: string) => {
    const next = filters.amenities.includes(amenity)
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];
    onChange({ ...filters, amenities: next });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-6 space-y-4">
      {/* Top Search & Sort Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder="Search by area, landmark, or facility name..."
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-slate-800 placeholder-slate-400"
          />
        </div>

        {/* Sort selector */}
        <div className="flex items-center space-x-2">
          <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-700 font-medium"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Vehicle Category Selector Pills */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Vehicle Category
          </span>
          <span className="text-xs text-slate-400 font-medium">{totalResults} facilities found</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {vehicleOptions.map((v) => {
            const isSelected = filters.vehicleType === v.value;
            const Icon = v.icon;
            return (
              <button
                key={v.value}
                onClick={() => onChange({ ...filters, vehicleType: v.value })}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Filters: Price Ranges & Amenities */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Quick Price Range buttons */}
        <div className="flex items-center space-x-2">
          <span className="font-semibold text-slate-500">Hourly Price:</span>
          <button
            onClick={() => onChange({ ...filters, minPrice: '', maxPrice: '40' })}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              filters.maxPrice === '40'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Under ₹40
          </button>
          <button
            onClick={() => onChange({ ...filters, minPrice: '40', maxPrice: '60' })}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              filters.minPrice === '40' && filters.maxPrice === '60'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            ₹40 - ₹60
          </button>
          <button
            onClick={() => onChange({ ...filters, minPrice: '60', maxPrice: '' })}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              filters.minPrice === '60' && filters.maxPrice === ''
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            ₹60+
          </button>
          {(filters.minPrice || filters.maxPrice) && (
            <button
              onClick={() => onChange({ ...filters, minPrice: '', maxPrice: '' })}
              className="text-xs text-rose-600 hover:underline ml-1"
            >
              Reset
            </button>
          )}
        </div>

        {/* Amenities toggles */}
        <div className="flex items-center flex-wrap gap-2">
          {amenityOptions.map((amenity) => {
            const isChecked = filters.amenities.includes(amenity.value);
            return (
              <button
                key={amenity.value}
                onClick={() => handleAmenityToggle(amenity.value)}
                className={`px-2.5 py-1 rounded-lg border text-xs transition-colors flex items-center space-x-1 ${
                  isChecked
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{amenity.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
