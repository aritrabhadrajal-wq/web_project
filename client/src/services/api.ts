const API_BASE = '/api';

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('smartpark_token');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  // Auth
  register: (body: any) => apiFetch<{ success: boolean; data: any }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => apiFetch<{ success: boolean; data: { token: string; user: any } }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getProfile: () => apiFetch<{ success: boolean; data: any }>('/auth/profile'),
  addVehicle: (body: any) => apiFetch<{ success: boolean; data: any }>('/auth/vehicles', { method: 'POST', body: JSON.stringify(body) }),
  deleteVehicle: (id: string) => apiFetch<{ success: boolean }>('/auth/vehicles/' + id, { method: 'DELETE' }),

  // Facilities & Search
  searchFacilities: (params: Record<string, any> = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
    });
    return apiFetch<{ success: boolean; count: number; data: any[] }>(`/parking?${query.toString()}`);
  },
  getFacility: (id: string) => apiFetch<{ success: boolean; data: any }>(`/parking/${id}`),
  createFacility: (body: any) => apiFetch<{ success: boolean; data: any }>('/parking', { method: 'POST', body: JSON.stringify(body) }),
  updateFacility: (id: string, body: any) => apiFetch<{ success: boolean; data: any }>(`/parking/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Slots
  getFacilitySlots: (facilityId: string) => apiFetch<{ success: boolean; data: any[] }>(`/parking/${facilityId}/slots`),
  updateSlotStatus: (slotId: string, status: string) =>
    apiFetch<{ success: boolean; data: any }>(`/parking/slots/${slotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ operationalStatus: status }),
    }),

  // Bookings
  createBooking: (body: any) => apiFetch<{ success: boolean; data: any }>('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  getUserBookings: () => apiFetch<{ success: boolean; data: any[] }>('/bookings'),
  getBooking: (id: string) => apiFetch<{ success: boolean; data: any }>(`/bookings/${id}`),
  cancelBooking: (id: string) => apiFetch<{ success: boolean }>(`/bookings/${id}`, { method: 'DELETE' }),

  // Check In & Check Out
  verifyTicket: (identifier: string) => apiFetch<{ success: boolean; data: any }>(`/check-in/verify?identifier=${encodeURIComponent(identifier)}`),
  checkIn: (identifier: string, remarks?: string) =>
    apiFetch<{ success: boolean; message: string; data: any }>('/check-in', {
      method: 'POST',
      body: JSON.stringify({ identifier, remarks }),
    }),
  checkOut: (identifier: string, remarks?: string, collectedAmount?: number) =>
    apiFetch<{ success: boolean; message: string; data: any }>('/check-out', {
      method: 'POST',
      body: JSON.stringify({ identifier, remarks, collectedAmount }),
    }),

  // Reviews
  createReview: (body: any) => apiFetch<{ success: boolean; data: any }>('/reviews', { method: 'POST', body: JSON.stringify(body) }),
  getFacilityReviews: (facilityId: string) => apiFetch<{ success: boolean; data: any[] }>(`/parking/${facilityId}/reviews`),

  // Dashboards
  getDriverOverview: () => apiFetch<{ success: boolean; data: any }>('/driver/overview'),
  getProviderOverview: () => apiFetch<{ success: boolean; data: any }>('/provider/overview'),
  getCaretakerOverview: () => apiFetch<{ success: boolean; data: any }>('/caretaker/overview'),
  getAdminOverview: () => apiFetch<{ success: boolean; data: any }>('/admin/overview'),
};
