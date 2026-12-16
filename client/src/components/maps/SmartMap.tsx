import React, { useEffect, useRef, useState } from 'react';
import { ParkingFacility } from '../../types';

interface SmartMapProps {
  facilities: ParkingFacility[];
  selectedFacility: ParkingFacility | null;
  onSelectFacility: (facility: ParkingFacility) => void;
  userCoords?: [number, number];
  destinationCoords?: [number, number];
  isTrackingLocation?: boolean;
}

interface GoogleMapModules {
  Marker: typeof google.maps.Marker;
  InfoWindow: typeof google.maps.InfoWindow;
  Polyline: typeof google.maps.Polyline;
  Place: typeof google.maps.places.Place;
  Route: typeof google.maps.routes.Route;
}

let googleMapsLoadPromise: Promise<void> | null = null;

const loadGoogleMaps = (): Promise<void> => {
  if (window.google?.maps) {
    return Promise.resolve();
  }
  if (googleMapsLoadPromise) {
    return googleMapsLoadPromise;
  }

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return Promise.reject(new Error('Set VITE_GOOGLE_MAPS_API_KEY in client/.env to load Google Maps.'));
  }

  googleMapsLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) {
        resolve();
      } else {
        reject(new Error('The Google Maps JavaScript API did not initialize correctly.'));
      }
    };
    script.onerror = () => reject(new Error('The Google Maps JavaScript API could not be loaded.'));
    document.head.appendChild(script);
  });

  return googleMapsLoadPromise;
};

const createFacilityInfoContent = (
  facility: ParkingFacility,
  onSelectFacility: (facility: ParkingFacility) => void,
): HTMLElement => {
  const content = document.createElement('div');
  content.className = 'w-56 p-1 text-slate-800';

  const status = document.createElement('div');
  status.className = `mb-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
    facility.availableCapacity > 0
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-rose-100 text-rose-800'
  }`;
  status.textContent = facility.availableCapacity > 0
    ? `${facility.availableCapacity} Bays Available`
    : 'Fully Occupied';

  const name = document.createElement('h4');
  name.className = 'mb-1 truncate text-xs font-bold leading-tight text-slate-900';
  name.textContent = facility.name;

  const address = document.createElement('p');
  address.className = 'mb-2 truncate text-[11px] text-slate-500';
  address.textContent = facility.address;

  const vehicleTypes = facility.pricingRules?.map((rule) => rule.vehicleCategory)
    ?? facility.slots?.map((slot) => slot.vehicleCategory);
  const vehicleInfo = document.createElement('p');
  vehicleInfo.className = 'mb-2 text-[11px] text-slate-600';
  vehicleInfo.textContent = `Vehicles: ${vehicleTypes?.length ? [...new Set(vehicleTypes)].join(', ') : 'See facility details'}`;

  const price = document.createElement('p');
  price.className = 'mb-2 border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900';
  price.textContent = `₹${facility.hourlyRate}/hr`;

  const select = document.createElement('button');
  select.type = 'button';
  select.className = 'w-full rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-600';
  select.textContent = 'Select & Get Directions';
  select.addEventListener('click', () => onSelectFacility(facility));

  content.append(status, name, address, vehicleInfo, price, select);
  return content;
};

const createPlaceInfoContent = (place: google.maps.places.Place): HTMLElement => {
  const content = document.createElement('div');
  content.className = 'w-56 p-1 text-slate-800';

  const name = document.createElement('h4');
  name.className = 'mb-1 text-xs font-bold text-slate-900';
  name.textContent = place.displayName || 'Nearby parking';

  const address = document.createElement('p');
  address.className = 'mb-2 text-[11px] text-slate-500';
  address.textContent = place.formattedAddress || '';

  const note = document.createElement('p');
  note.className = 'text-[11px] text-slate-600';
  note.textContent = 'Google Maps place · not bookable through SmartPark';

  content.append(name, address, note);
  return content;
};

export const SmartMap: React.FC<SmartMapProps> = ({
  facilities,
  selectedFacility,
  onSelectFacility,
<<<<<<< Updated upstream
  userCoords,
}) => {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const modulesRef = useRef<GoogleMapModules | null>(null);
  const facilityMarkersRef = useRef<google.maps.Marker[]>([]);
  const placeMarkersRef = useRef<google.maps.Marker[]>([]);
  const routeLinesRef = useRef<google.maps.Polyline[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');

  const defaultCenter: google.maps.LatLngLiteral = selectedFacility
    ? { lat: selectedFacility.latitude, lng: selectedFacility.longitude }
    : userCoords
      ? { lat: userCoords[0], lng: userCoords[1] }
      : { lat: 12.9716, lng: 77.6412 };
  const facilityLocationsKey = facilities
    .map((facility) => `${facility.id}:${facility.latitude},${facility.longitude}`)
    .join('|');

  useEffect(() => {
    let active = true;

    const initializeMap = async () => {
      try {
        await loadGoogleMaps();
        const [mapsLibrary, placesLibrary, routesLibrary] = await Promise.all([
          google.maps.importLibrary('maps') as Promise<google.maps.MapsLibrary>,
          google.maps.importLibrary('places') as Promise<google.maps.PlacesLibrary>,
          google.maps.importLibrary('routes') as Promise<google.maps.RoutesLibrary>,
        ]);
        if (!active || !mapElementRef.current) return;

        modulesRef.current = {
          Marker: google.maps.Marker,
          InfoWindow: google.maps.InfoWindow,
          Polyline: google.maps.Polyline,
          Place: placesLibrary.Place,
          Route: routesLibrary.Route,
        };
        const map = new mapsLibrary.Map(mapElementRef.current, {
          center: defaultCenter,
          zoom: selectedFacility ? 15 : 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        mapRef.current = map;
        infoWindowRef.current = new google.maps.InfoWindow();
        setMapReady(true);
      } catch (error) {
        if (active) {
          setMapError(error instanceof Error ? error.message : 'Google Maps could not be initialized.');
        }
      }
    };

    initializeMap();
    return () => {
      active = false;
      if (mapRef.current) google.maps.event.clearInstanceListeners(mapRef.current);
    };
  }, []);

  const onSelectFacilityRef = useRef(onSelectFacility);
  onSelectFacilityRef.current = onSelectFacility;

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.panTo(defaultCenter);
    map.setZoom(selectedFacility ? 15 : 13);
  }, [mapReady, selectedFacility, userCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const modules = modulesRef.current;
    if (!map || !modules) return;

    facilityMarkersRef.current.forEach((marker) => {
      marker.setMap(null);
      google.maps.event.clearInstanceListeners(marker);
    });
    facilityMarkersRef.current = [];

    facilities.forEach((facility) => {
      const isAvailable = facility.availableCapacity > 0;
      const marker = new modules.Marker({
        map,
        position: { lat: facility.latitude, lng: facility.longitude },
        title: facility.name,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: isAvailable ? '#10b981' : '#ef4444',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 13,
        },
        label: {
          text: String(facility.availableCapacity),
          color: '#ffffff',
          fontWeight: '700',
          fontSize: '11px',
        },
        zIndex: 1,
      });
      marker.addListener('click', () => {
        onSelectFacilityRef.current(facility);
        infoWindowRef.current?.setContent(
          createFacilityInfoContent(facility, (selected) => onSelectFacilityRef.current(selected)),
        );
        infoWindowRef.current?.open({ map, anchor: marker });
      });
      facilityMarkersRef.current.push(marker);
    });

    if (userCoords) {
      const userMarker = new modules.Marker({
        map,
        position: { lat: userCoords[0], lng: userCoords[1] },
        title: 'Your current location',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: '#3b82f6',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
          scale: 8,
        },
        zIndex: 3,
      });
      userMarker.addListener('click', () => {
        const content = document.createElement('div');
        content.className = 'p-1 text-xs font-semibold text-slate-800';
        content.textContent = 'Your current location';
        infoWindowRef.current?.setContent(content);
        infoWindowRef.current?.open({ map, anchor: userMarker });
      });
      facilityMarkersRef.current.push(userMarker);
    }

    return () => {
      facilityMarkersRef.current.forEach((marker) => {
        marker.setMap(null);
        google.maps.event.clearInstanceListeners(marker);
      });
      facilityMarkersRef.current = [];
    };
  }, [facilities, mapReady, userCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const modules = modulesRef.current;
    if (!map || !modules) return;

    let active = true;
    placeMarkersRef.current.forEach((marker) => marker.setMap(null));
    placeMarkersRef.current = [];

    const searchNearbyParking = async () => {
      try {
        const { places } = await modules.Place.searchNearby({
          fields: ['displayName', 'location', 'formattedAddress'],
          locationRestriction: { center: defaultCenter, radius: 5000 },
          includedPrimaryTypes: ['parking'],
          maxResultCount: 20,
        });
        if (!active) return;

        places.forEach((place) => {
          if (!place.location) return;
          const placeLocation = place.location.toJSON();
          const overlapsSmartPark = facilities.some((facility) => {
            const toRadians = (degrees: number) => degrees * Math.PI / 180;
            const latitudeDelta = toRadians(facility.latitude - placeLocation.lat);
            const longitudeDelta = toRadians(facility.longitude - placeLocation.lng);
            const latitude1 = toRadians(placeLocation.lat);
            const latitude2 = toRadians(facility.latitude);
            const haversine = Math.sin(latitudeDelta / 2) ** 2
              + Math.cos(latitude1) * Math.cos(latitude2) * Math.sin(longitudeDelta / 2) ** 2;
            return 6371000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)) < 50;
          });
          if (overlapsSmartPark) return;

          const marker = new modules.Marker({
            map,
            position: place.location,
            title: place.displayName || 'Nearby parking',
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: '#6366f1',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
              scale: 9,
            },
            label: { text: 'P', color: '#ffffff', fontWeight: '700', fontSize: '11px' },
            zIndex: 0,
          });
          marker.addListener('click', () => {
            infoWindowRef.current?.setContent(createPlaceInfoContent(place));
            infoWindowRef.current?.open({ map, anchor: marker });
          });
          placeMarkersRef.current.push(marker);
        });
      } catch (error) {
        console.error('Failed to search nearby parking places:', error);
      }
    };

    searchNearbyParking();
    return () => {
      active = false;
      placeMarkersRef.current.forEach((marker) => marker.setMap(null));
      placeMarkersRef.current = [];
    };
  }, [facilityLocationsKey, mapReady, userCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const modules = modulesRef.current;
    if (!map || !modules) return;

    let active = true;
    routeLinesRef.current.forEach((line) => line.setMap(null));
    routeLinesRef.current = [];

    if (!selectedFacility || !userCoords) return;

    const drawRoute = async () => {
      try {
        const { routes } = await modules.Route.computeRoutes({
          origin: { lat: userCoords[0], lng: userCoords[1] },
          destination: { lat: selectedFacility.latitude, lng: selectedFacility.longitude },
          travelMode: 'DRIVING',
          fields: ['path'],
        });
        if (!active || !routes?.[0]) return;

        const lines = routes[0].createPolylines();
        lines.forEach((line) => {
          line.setOptions({ strokeColor: '#059669', strokeOpacity: 0.9, strokeWeight: 4 });
          line.setMap(map);
        });
        routeLinesRef.current = lines;
      } catch (error) {
        console.error('Failed to calculate the Google Maps route:', error);
      }
    };

    drawRoute();
    return () => {
      active = false;
      routeLinesRef.current.forEach((line) => line.setMap(null));
      routeLinesRef.current = [];
    };
  }, [mapReady, selectedFacility, userCoords]);
=======
  userCoords = [12.9716, 77.6412], // Default Bangalore Center
  destinationCoords,
  isTrackingLocation = false,
}) => {
  const defaultCenter: [number, number] = isTrackingLocation
    ? userCoords
    : selectedFacility
    ? [selectedFacility.latitude, selectedFacility.longitude]
    : userCoords;
>>>>>>> Stashed changes

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <div ref={mapElementRef} className="w-full h-full z-10" />
      {!mapReady && !mapError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100 text-sm font-medium text-slate-600">
          Loading Google Maps…
        </div>
      )}
      {mapError && (
        <div role="alert" className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100 p-6 text-center text-sm font-medium text-rose-700">
          {mapError}
        </div>
      )}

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
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
          <span className="text-slate-700 font-medium">Nearby</span>
        </div>
      </div>
    </div>
  );
};
