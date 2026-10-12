export type UserRole = 'DRIVER' | 'PARKING_OWNER' | 'CARETAKER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: string;
  createdAt: string;
  vehicles?: Vehicle[];
}

export type VehicleCategory = 'MOTORCYCLE' | 'SCOOTER' | 'CAR' | 'SUV' | 'VAN' | 'TRUCK';

export interface Vehicle {
  id: string;
  userId: string;
  licensePlate: string;
  model?: string;
  vehicleType: VehicleCategory;
  isDefault: boolean;
  createdAt: string;
}

export interface ParkingImage {
  id: string;
  facilityId: string;
  url: string;
  caption?: string;
  isPrimary: boolean;
  displayOrder: number;
  isSample: boolean;
}

export interface PricingRule {
  id: string;
  facilityId: string;
  vehicleCategory: VehicleCategory;
  hourlyRate: number;
  dailyRate: number;
  overtimeRatePerHour: number;
  gracePeriodMinutes: number;
}

export type SlotStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'MAINTENANCE';

export interface ParkingSlot {
  id: string;
  facilityId: string;
  slotNumber: string;
  vehicleCategory: VehicleCategory;
  operationalStatus: SlotStatus;
  floorLevel: string;
  currentBookingId?: string;
}

export interface ParkingFacility {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  state: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
  contactPhone: string;
  operatingHours: string;
  modelType: 'BAY_ASSIGNED' | 'CAPACITY_BASED';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  facilityStatus: 'OPEN' | 'CLOSED' | 'UNDER_MAINTENANCE';
  totalCapacity: number;
  availableCapacity: number;
  coveredParking: boolean;
  amenities: string[];
  hourlyRate: number;
  dailyRate: number;
  rating: number;
  reviewCount: number;
  distanceKm?: number | null;
  images: ParkingImage[];
  pricingRules?: PricingRule[];
  slots?: ParkingSlot[];
  slotsSummary?: {
    available: number;
    occupied: number;
    reserved: number;
    maintenance: number;
    total: number;
  };
  owner?: { id: string; name: string; phone: string };
  upiId?: string;
}

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'PAYMENT_FAILED'
  | 'NO_SHOW';

export interface Ticket {
  id: string;
  bookingId: string;
  ticketNumber: string;
  qrToken: string;
  qrCodeDataUrl?: string;
  status: 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED';
  createdAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  paymentMethod: 'ONLINE_GATEWAY' | 'UPI_QR' | 'CASH';
  gatewayTxnRef?: string;
  paymentStatus: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  paidAt: string;
  receiptNumber: string;
}

export interface Booking {
  id: string;
  bookingRef: string;
  userId: string;
  facilityId: string;
  vehicleId?: string;
  assignedSlotId?: string;
  startTime: string;
  expectedEndTime: string;
  actualCheckInTime?: string;
  actualCheckOutTime?: string;
  status: BookingStatus;
  vehicleType: VehicleCategory;
  vehiclePlate?: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod: string;
  cancellationReason?: string;
  createdAt: string;
  facility?: ParkingFacility;
  assignedSlot?: { slotNumber: string; floorLevel: string };
  ticket?: Ticket;
  payments?: Payment[];
  reviews?: Review[];
  user?: { id: string; name: string; email: string; phone?: string };
}

export interface Review {
  id: string;
  userId: string;
  facilityId: string;
  bookingId: string;
  rating: number;
  comment: string;
  moderationStatus: string;
  createdAt: string;
  user?: { id: string; name: string };
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}
