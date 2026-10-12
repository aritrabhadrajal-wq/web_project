import React from 'react';
import { ParkingSlot, SlotStatus } from '../../types';
import { Car, Bike, Truck, Check, AlertCircle, Wrench } from 'lucide-react';

interface BayVisualizerProps {
  slots: ParkingSlot[];
  selectedSlotId?: string;
  onSlotSelect?: (slot: ParkingSlot) => void;
  interactive?: boolean;
  totalCapacity?: number;
  availableCapacity?: number;
  modelType?: 'BAY_ASSIGNED' | 'CAPACITY_BASED';
}

export const BayVisualizer: React.FC<BayVisualizerProps> = ({
  slots,
  selectedSlotId,
  onSlotSelect,
  interactive = true,
  totalCapacity = 24,
  availableCapacity = 16,
  modelType = 'BAY_ASSIGNED',
}) => {
  if (modelType === 'CAPACITY_BASED' || slots.length === 0) {
    const occupancyPercent = Math.round(((totalCapacity - availableCapacity) / totalCapacity) * 100);
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-slate-800">Live Facility Capacity</span>
          <span className="text-sm font-extrabold text-emerald-700">
            {availableCapacity} of {totalCapacity} spaces open
          </span>
        </div>
        <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              occupancyPercent > 85 ? 'bg-rose-500' : occupancyPercent > 60 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${occupancyPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
          <span>{totalCapacity - availableCapacity} Occupied</span>
          <span>{occupancyPercent}% Capacity</span>
        </div>
      </div>
    );
  }

  // Summary counts
  const availableCount = slots.filter((s) => s.operationalStatus === 'AVAILABLE').length;
  const occupiedCount = slots.filter((s) => s.operationalStatus === 'OCCUPIED').length;
  const reservedCount = slots.filter((s) => s.operationalStatus === 'RESERVED').length;
  const maintenanceCount = slots.filter((s) => s.operationalStatus === 'MAINTENANCE').length;

  const getSlotColorClass = (status: SlotStatus, isSelected: boolean) => {
    if (isSelected) {
      return 'bg-emerald-600 text-white border-emerald-700 ring-4 ring-emerald-500/20 shadow-md scale-105';
    }
    switch (status) {
      case 'AVAILABLE':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 hover:border-emerald-400 cursor-pointer shadow-sm';
      case 'OCCUPIED':
        return 'bg-rose-50 text-rose-800 border-rose-300 opacity-90 cursor-not-allowed';
      case 'RESERVED':
        return 'bg-amber-50 text-amber-800 border-amber-300 opacity-90 cursor-not-allowed';
      case 'MAINTENANCE':
        return 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getVehicleIcon = (cat: string) => {
    switch (cat) {
      case 'MOTORCYCLE':
      case 'SCOOTER':
        return <Bike className="w-3.5 h-3.5" />;
      case 'TRUCK':
        return <Truck className="w-3.5 h-3.5" />;
      default:
        return <Car className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      {/* Legend & Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h4 className="font-extrabold text-slate-900 text-sm">Interactive Bay Layout</h4>
          <p className="text-xs text-slate-500">Live operational status synchronized via Server-Sent Events</p>
        </div>

        <div className="flex items-center space-x-3 text-xs font-semibold">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-slate-700">Available ({availableCount})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            <span className="text-slate-700">Occupied ({occupiedCount})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span className="text-slate-700">Reserved ({reservedCount})</span>
          </div>
          {maintenanceCount > 0 && (
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
              <span className="text-slate-500">Maint ({maintenanceCount})</span>
            </div>
          )}
        </div>
      </div>

      {/* Grid of Slots */}
      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
        {slots.map((slot) => {
          const isSelected = selectedSlotId === slot.id;
          const isSelectable = interactive && slot.operationalStatus === 'AVAILABLE';

          return (
            <button
              key={slot.id}
              type="button"
              disabled={!isSelectable && !isSelected}
              onClick={() => isSelectable && onSlotSelect?.(slot)}
              className={`relative flex flex-col items-center justify-between p-2.5 rounded-xl border-2 transition-all text-center h-20 ${getSlotColorClass(
                slot.operationalStatus,
                isSelected
              )}`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[10px] font-bold opacity-75">{slot.floorLevel}</span>
                {getVehicleIcon(slot.vehicleCategory)}
              </div>

              <div className="font-black text-sm tracking-tight">{slot.slotNumber}</div>

              <div className="text-[9px] uppercase font-bold tracking-wider">
                {isSelected ? 'SELECTED' : slot.operationalStatus}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
