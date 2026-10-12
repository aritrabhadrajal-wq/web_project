import { describe, it, expect, beforeAll } from 'vitest';

const BASE_URL = 'http://localhost:5000/api';

describe('SmartPark Full-Stack End-to-End API Workflows', () => {
  let driverToken = '';
  let caretakerToken = '';
  let providerToken = '';
  let facilityId = '';
  let createdBookingRef = '';
  let createdTicketNumber = '';

  beforeAll(async () => {
    // 1. Authenticate as Driver
    const driverRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'driver@smartpark.com', password: 'SmartPark@2026' }),
    }).then(r => r.json());
    driverToken = driverRes.data.token;

    // 2. Authenticate as Caretaker
    const caretakerRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'caretaker@smartpark.com', password: 'SmartPark@2026' }),
    }).then(r => r.json());
    caretakerToken = caretakerRes.data.token;

    // 3. Authenticate as Provider
    const providerRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@smartpark.com', password: 'SmartPark@2026' }),
    }).then(r => r.json());
    providerToken = providerRes.data.token;
  });

  it('Health Check responds with status ok', async () => {
    const res = await fetch(`${BASE_URL}/health`).then(r => r.json());
    expect(res.status).toBe('ok');
    expect(res.app).toBe('SmartPark API');
  });

  it('Searches parking facilities with coordinates and filters', async () => {
    const res = await fetch(`${BASE_URL}/parking?lat=12.9716&lng=77.6412&radius=10&vehicleType=CAR`).then(r => r.json());
    expect(res.success).toBe(true);
    expect(res.count).toBeGreaterThan(0);
    expect(res.data[0]).toHaveProperty('id');
    expect(res.data[0]).toHaveProperty('name');
    expect(res.data[0]).toHaveProperty('availableCapacity');
    expect(res.data[0]).toHaveProperty('distanceKm');
    facilityId = res.data[0].id;
  });

  it('Fetches facility details and bay layout summary', async () => {
    const res = await fetch(`${BASE_URL}/parking/${facilityId}`).then(r => r.json());
    expect(res.success).toBe(true);
    expect(res.data.name).toBeDefined();
    expect(res.data.slotsSummary).toBeDefined();
    expect(res.data.slotsSummary.total).toBeGreaterThan(0);
  });

  it('Driver creates a new booking with numbered ticket & QR code', async () => {
    const startTime = new Date();
    const expectedEndTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000); // 2 hours

    const res = await fetch(`${BASE_URL}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        facilityId,
        vehicleType: 'CAR',
        vehiclePlate: 'KA 03 MX 8492',
        startTime: startTime.toISOString(),
        expectedEndTime: expectedEndTime.toISOString(),
        paymentMethod: 'UPI_QR',
      }),
    }).then(r => r.json());

    expect(res.success).toBe(true);
    expect(res.data.bookingRef).toMatch(/^BK-\d+-[A-F0-9]+$/);
    expect(res.data.ticket).toBeDefined();
    expect(res.data.ticket.ticketNumber).toMatch(/^SP-/);
    expect(res.data.ticket.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);

    createdBookingRef = res.data.bookingRef;
    createdTicketNumber = res.data.ticket.ticketNumber;
  });

  it('Caretaker verifies the ticket by ticket number', async () => {
    const res = await fetch(`${BASE_URL}/check-in/verify?identifier=${createdTicketNumber}`, {
      headers: { Authorization: `Bearer ${caretakerToken}` },
    }).then(r => r.json());

    expect(res.success).toBe(true);
    expect(res.data.bookingRef).toBe(createdBookingRef);
    expect(res.data.status).toBe('CONFIRMED');
  });

  it('Caretaker performs atomic Check-In and updates status to CHECKED_IN', async () => {
    const res = await fetch(`${BASE_URL}/check-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${caretakerToken}`,
      },
      body: JSON.stringify({
        identifier: createdTicketNumber,
        remarks: 'Automated barrier verified',
      }),
    }).then(r => r.json());

    expect(res.success).toBe(true);
    expect(res.data.booking.status).toBe('CHECKED_IN');
    expect(res.data.checkInTime).toBeDefined();
  });

  it('Caretaker performs atomic Check-Out and releases the slot', async () => {
    const res = await fetch(`${BASE_URL}/check-out`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${caretakerToken}`,
      },
      body: JSON.stringify({
        identifier: createdTicketNumber,
        remarks: 'Automated exit barrier release',
      }),
    }).then(r => r.json());

    expect(res.success).toBe(true);
    expect(res.data.booking.status).toBe('COMPLETED');
    expect(res.data.checkOutTime).toBeDefined();
    expect(res.data.finalPricing).toBeDefined();
  });

  it('Driver submits a verified review for the completed booking', async () => {
    // Fetch booking to get ID
    const bookingRes = await fetch(`${BASE_URL}/bookings`, {
      headers: { Authorization: `Bearer ${driverToken}` },
    }).then(r => r.json());
    const myBooking = bookingRes.data.find((b: any) => b.bookingRef === createdBookingRef);

    const reviewRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        facilityId,
        bookingId: myBooking.id,
        rating: 5,
        comment: 'Great experience! Seamless check-in and checkout.',
      }),
    }).then(r => r.json());

    expect(reviewRes.success).toBe(true);
    expect(reviewRes.data.rating).toBe(5);
  });

  it('Provider overview reflects revenue and operations', async () => {
    const res = await fetch(`${BASE_URL}/provider/overview`, {
      headers: { Authorization: `Bearer ${providerToken}` },
    }).then(r => r.json());

    expect(res.success).toBe(true);
    expect(res.data.stats).toBeDefined();
    expect(res.data.stats.facilityCount).toBeGreaterThan(0);
    expect(res.data.stats.todayRevenue).toBeGreaterThanOrEqual(0);
  });
});
