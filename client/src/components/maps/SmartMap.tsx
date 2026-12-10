import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { ParkingFacility } from '../../types';
import { Star, Shield, Navigation } from 'lucide-react';

// Fix Leaflet marker icons in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom styled parking pin icons with live capacity
const createCustomMarker = (capacity: number, isSelected: boolean) => {
  const isAvailable = capacity > 0;
  const bgColor = isAvailable ? '#10b981' : '#ef4444'; // Green or Red
  const ring = isSelected ? 'box-shadow: 0 0 0 4px #0f172a, 0 8px 16px rgba(0,0,0,0.3); transform: scale(1.15);' : 'box-shadow: 0 4px 10px rgba(0,0,0,0.2);';

  const html = `
    <div style="
      background-color: ${bgColor};
      color: white;
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid white;
      transition: all 0.2s ease;
      ${ring}
    ">
      <div style="transform: rotate(45deg); font-weight: 800; font-size: 13px; font-family: sans-serif;">
        ${capacity}
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-parking-marker',
    html,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
};

// Helper component to smoothly center map on selected facility
const MapController: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 });
  }, [center, zoom, map]);
  return null;
};

interface SmartMapProps {
  facilities: ParkingFacility[];
  selectedFacility: ParkingFacility | null;
  onSelectFacility: (facility: ParkingFacility) => void;
  userCoords?: [number, number];
  destinationCoords?: [number, number];
}

export const SmartMap: React.FC<SmartMapProps> = ({
  facilities,
  selectedFacility,
  onSelectFacility,
  userCoords,
  destinationCoords,
}) => {
  const defaultCenter: [number, number] = selectedFacility
    ? [selectedFacility.latitude, selectedFacility.longitude]
    : userCoords || [12.9716, 77.6412];

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <MapContainer
        center={defaultCenter}
        zoom={selectedFacility ? 15 : 13}
        scrollWheelZoom={true}
        className="w-full h-full z-10"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController center={defaultCenter} zoom={selectedFacility ? 15 : 13} />

        {/* User Location Marker */}
        {userCoords && (
          <Marker
            position={userCoords}
            icon={L.divIcon({
              className: 'user-location-marker',
              html: `
                <div style="
                  background: #3b82f6;
                  width: 20px;
                  height: 20px;
                  border-radius: 50%;
                  border: 3px solid white;
                  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.4);
                "></div>
              `,
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            })}
          >
            <Popup>
              <div className="p-1 text-xs font-semibold text-slate-800">
                Your current location
              </div>
            </Popup>
          </Marker>
        )}

        {/* Route Polyline if facility is selected */}
        {selectedFacility && userCoords && (
          <Polyline
            positions={[
              userCoords,
              [
                (userCoords[0] + selectedFacility.latitude) / 2 + 0.002,
                (userCoords[1] + selectedFacility.longitude) / 2 - 0.002,
              ],
              [selectedFacility.latitude, selectedFacility.longitude],
            ]}
            color="#059669"
            weight={4}
            dashArray="8, 6"
          />
        )}

        {/* Parking Facilities Markers */}
        {facilities.map((facility) => {
          const isSelected = selectedFacility?.id === facility.id;
          return (
            <Marker
              key={facility.id}
              position={[facility.latitude, facility.longitude]}
              icon={createCustomMarker(facility.availableCapacity, isSelected)}
              eventHandlers={{
                click: () => onSelectFacility(facility),
              }}
            >
              <Popup className="smartpark-popup">
                <div className="w-56 p-1 text-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        facility.availableCapacity > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {facility.availableCapacity > 0
                        ? `${facility.availableCapacity} Bays Left`
                        : 'Fully Occupied'}
                    </span>
                    <span className="flex items-center text-xs font-bold text-amber-600">
                      <Star className="w-3 h-3 fill-amber-500 mr-0.5" />
                      {facility.rating}
                    </span>
                  </div>

                  <h4 className="font-bold text-xs text-slate-900 leading-tight mb-1 truncate">
                    {facility.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate mb-2">
                    {facility.address}
                  </p>

                  <div className="flex items-baseline justify-between border-t border-slate-100 pt-2 mb-2">
                    <div>
                      <span className="text-base font-extrabold text-slate-900">
                        ₹{facility.hourlyRate}
                      </span>
                      <span className="text-[10px] text-slate-500">/hr</span>
                    </div>
                    {facility.distanceKm !== null && facility.distanceKm !== undefined && (
                      <span className="text-[11px] text-slate-500 flex items-center">
                        <Navigation className="w-3 h-3 mr-0.5 text-slate-400" />
                        {facility.distanceKm} km away
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => onSelectFacility(facility)}
                    className="w-full py-1.5 px-3 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1"
                  >
                    <span>Select & Get Directions</span>
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Floating Map Legend */}
      <div className="absolute bottom-4 right-4 z-20 bg-white/95 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-200 shadow-md text-[11px] flex items-center space-x-4">
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span className="text-slate-700 font-medium">Available</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          <span className="text-slate-700 font-medium">Full</span>
        </div>
        {userCoords && (
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <span className="text-slate-700 font-medium">You</span>
          </div>
        )}
      </div>
    </div>
  );
};
