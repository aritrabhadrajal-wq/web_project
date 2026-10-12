import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting SmartPark Database Seeding ---');

  // Clear existing records cleanly
  await prisma.availabilityEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.checkInOutRecord.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.pricingRule.deleteMany();
  await prisma.parkingSlot.deleteMany();
  await prisma.parkingImage.deleteMany();
  await prisma.parkingFacility.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('SmartPark@2026', 10);

  // 1. Create Core Users
  const driverUser = await prisma.user.create({
    data: {
      name: 'Rahul Sharma',
      email: 'driver@smartpark.com',
      password: hashedPassword,
      phone: '+91 98765 43210',
      role: 'DRIVER',
      status: 'ACTIVE',
    },
  });

  const ownerUser = await prisma.user.create({
    data: {
      name: 'Priya Patel',
      email: 'owner@smartpark.com',
      password: hashedPassword,
      phone: '+91 98220 11223',
      role: 'PARKING_OWNER',
      status: 'ACTIVE',
    },
  });

  const caretakerUser = await prisma.user.create({
    data: {
      name: 'Amit Verma',
      email: 'caretaker@smartpark.com',
      password: hashedPassword,
      phone: '+91 97110 55443',
      role: 'CARETAKER',
      status: 'ACTIVE',
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      name: 'Vikram Malhotra',
      email: 'admin@smartpark.com',
      password: hashedPassword,
      phone: '+91 99000 88776',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log('Users created: Driver, Owner, Caretaker, Admin');

  // 2. Driver Registered Vehicles
  const carVehicle = await prisma.vehicle.create({
    data: {
      userId: driverUser.id,
      licensePlate: 'KA 03 MX 8492',
      model: 'Hyundai Creta (White)',
      vehicleType: 'SUV',
      isDefault: true,
    },
  });

  const bikeVehicle = await prisma.vehicle.create({
    data: {
      userId: driverUser.id,
      licensePlate: 'KA 05 AB 1234',
      model: 'Royal Enfield Classic 350',
      vehicleType: 'MOTORCYCLE',
      isDefault: false,
    },
  });

  // 3. Create Parking Facilities with Verified Coordinates
  // Facility 1: Indiranagar Smart Multi-Level Garage (Bangalore)
  const facility1 = await prisma.parkingFacility.create({
    data: {
      ownerId: ownerUser.id,
      name: 'Indiranagar 100ft Automated Multi-Level Parking',
      description: 'Modern covered multi-level automated parking garage right on 100 Feet Road, Indiranagar. Equipped with 24/7 security guard, fast EV charging, and high-clearance bays.',
      address: '100 Feet Rd, HAL 2nd Stage, Indiranagar',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560038',
      latitude: 12.9716,
      longitude: 77.6412,
      entranceLatitude: 12.9718,
      entranceLongitude: 77.6415,
      contactPhone: '+91 80 4123 9000',
      operatingHours: '24/7',
      modelType: 'BAY_ASSIGNED',
      approvalStatus: 'APPROVED',
      facilityStatus: 'OPEN',
      totalCapacity: 24,
      availableCapacity: 16,
      coveredParking: true,
      amenities: 'CCTV,24/7 Guard,EV Fast Charging,Covered Bays,Wheelchair Access,Restrooms',
      upiId: 'indiranagar.smartpark@okhdfcbank',
      caretakers: { connect: [{ id: caretakerUser.id }] },
    },
  });

  // Facility 2: Koramangala Sony World Junction Express Lot
  const facility2 = await prisma.parkingFacility.create({
    data: {
      ownerId: ownerUser.id,
      name: 'Koramangala Sony World Junction Express Lot',
      description: 'Prime parking spot located 2 minutes from Sony World Signal. Paved parking with 24/7 CCTV surveillance, boom barriers, and dedicated two-wheeler bays.',
      address: '80 Feet Rd, 4th Block, Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560034',
      latitude: 12.9352,
      longitude: 77.6245,
      entranceLatitude: 12.9354,
      entranceLongitude: 77.6247,
      contactPhone: '+91 80 2553 4400',
      operatingHours: '06:00 AM - 11:30 PM',
      modelType: 'BAY_ASSIGNED',
      approvalStatus: 'APPROVED',
      facilityStatus: 'OPEN',
      totalCapacity: 20,
      availableCapacity: 12,
      coveredParking: false,
      amenities: 'CCTV,Boom Barrier,Security Guard,Water Wash Available',
      upiId: 'koramangala.parking@okicici',
      caretakers: { connect: [{ id: caretakerUser.id }] },
    },
  });

  // Facility 3: MG Road Metro Plaza Smart Garage
  const facility3 = await prisma.parkingFacility.create({
    data: {
      ownerId: ownerUser.id,
      name: 'MG Road Metro Plaza Underground Garage',
      description: 'Underground temperature-controlled parking facility right next to MG Road Metro Station. Ideal for daily commuters, shoppers on Brigade Road and Church Street.',
      address: 'MG Road, Ashok Nagar, Next to Metro Station Gate 2',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560001',
      latitude: 12.9756,
      longitude: 77.6066,
      entranceLatitude: 12.9758,
      entranceLongitude: 77.6068,
      contactPhone: '+91 80 2296 8800',
      operatingHours: '24/7',
      modelType: 'BAY_ASSIGNED',
      approvalStatus: 'APPROVED',
      facilityStatus: 'OPEN',
      totalCapacity: 30,
      availableCapacity: 22,
      coveredParking: true,
      amenities: 'Underground,CCTV,Metro Connected,EV Charging,Security Guard,Elevator Access',
      upiId: 'mgroad.smartpark@okaxis',
      caretakers: { connect: [{ id: caretakerUser.id }] },
    },
  });

  // Facility 4: BKC Diamond Hub Premium Parking (Mumbai)
  const facility4 = await prisma.parkingFacility.create({
    data: {
      ownerId: ownerUser.id,
      name: 'BKC Diamond Hub Corporate Parking',
      description: 'Corporate executive parking facility in the heart of Bandra Kurla Complex. Extra wide bays, automated license plate recognition, and concierge assistance.',
      address: 'G Block, Bandra Kurla Complex, Bandra East',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400051',
      latitude: 19.0657,
      longitude: 72.8687,
      entranceLatitude: 19.0660,
      entranceLongitude: 72.8689,
      contactPhone: '+91 22 6150 7700',
      operatingHours: '24/7',
      modelType: 'BAY_ASSIGNED',
      approvalStatus: 'APPROVED',
      facilityStatus: 'OPEN',
      totalCapacity: 25,
      availableCapacity: 18,
      coveredParking: true,
      amenities: 'Valet Service,CCTV,EV Fast Charging,Covered,Restrooms,Luggage Assistance',
      upiId: 'bkc.diamondpark@okhdfcbank',
      caretakers: { connect: [{ id: caretakerUser.id }] },
    },
  });

  // Facility 5: Connaught Place Central Hub (Delhi)
  const facility5 = await prisma.parkingFacility.create({
    data: {
      ownerId: ownerUser.id,
      name: 'Connaught Place Block-B Automated Hub',
      description: 'Safe and central parking facility near Rajiv Chowk Metro and Inner Circle restaurants. Dedicated staff on site, well lit with easy access.',
      address: 'Block B, Inner Circle, Connaught Place',
      city: 'Delhi',
      state: 'Delhi',
      postalCode: '110001',
      latitude: 28.6315,
      longitude: 77.2167,
      entranceLatitude: 28.6317,
      entranceLongitude: 77.2169,
      contactPhone: '+91 11 2334 1122',
      operatingHours: '07:00 AM - 12:00 AM',
      modelType: 'CAPACITY_BASED',
      approvalStatus: 'APPROVED',
      facilityStatus: 'OPEN',
      totalCapacity: 40,
      availableCapacity: 28,
      coveredParking: true,
      amenities: 'CCTV,Security Guard,Lighting,Near Metro',
      upiId: 'cp.smartpark@okicici',
    },
  });

  console.log('Created 5 parking facilities across Bangalore, Mumbai, and Delhi');

  // 4. Facility Images
  const sampleImages = [
    {
      facilityId: facility1.id,
      url: 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80',
      caption: 'Indiranagar Multi-level Entrance & Security Gate',
      isPrimary: true,
      displayOrder: 1,
      isSample: true,
    },
    {
      facilityId: facility1.id,
      url: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=1200&q=80',
      caption: 'Spacious Covered Bays with LED Guidance',
      isPrimary: false,
      displayOrder: 2,
      isSample: true,
    },
    {
      facilityId: facility2.id,
      url: 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?auto=format&fit=crop&w=1200&q=80',
      caption: 'Koramangala Paved Express Parking Bays',
      isPrimary: true,
      displayOrder: 1,
      isSample: true,
    },
    {
      facilityId: facility3.id,
      url: 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=1200&q=80',
      caption: 'MG Road Underground Well-lit Parking Facility',
      isPrimary: true,
      displayOrder: 1,
      isSample: true,
    },
    {
      facilityId: facility4.id,
      url: 'https://images.unsplash.com/photo-1621929747188-0b4dc28498d2?auto=format&fit=crop&w=1200&q=80',
      caption: 'BKC Corporate Parking Hub Exterior and Access Ramp',
      isPrimary: true,
      displayOrder: 1,
      isSample: true,
    },
    {
      facilityId: facility5.id,
      url: 'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?auto=format&fit=crop&w=1200&q=80',
      caption: 'Connaught Place Central Hub Entrance',
      isPrimary: true,
      displayOrder: 1,
      isSample: true,
    },
  ];

  await prisma.parkingImage.createMany({ data: sampleImages });

  // 5. Pricing Rules
  const facilities = [facility1, facility2, facility3, facility4, facility5];
  for (const f of facilities) {
    const baseCarHourly = f.id === facility4.id ? 80 : f.id === facility1.id ? 50 : 40;
    const baseCarDaily = baseCarHourly * 7.5;

    await prisma.pricingRule.createMany({
      data: [
        {
          facilityId: f.id,
          vehicleCategory: 'MOTORCYCLE',
          hourlyRate: Math.round(baseCarHourly * 0.4),
          dailyRate: Math.round(baseCarDaily * 0.4),
          overtimeRatePerHour: Math.round(baseCarHourly * 0.6),
          gracePeriodMinutes: 15,
        },
        {
          facilityId: f.id,
          vehicleCategory: 'SCOOTER',
          hourlyRate: Math.round(baseCarHourly * 0.4),
          dailyRate: Math.round(baseCarDaily * 0.4),
          overtimeRatePerHour: Math.round(baseCarHourly * 0.6),
          gracePeriodMinutes: 15,
        },
        {
          facilityId: f.id,
          vehicleCategory: 'CAR',
          hourlyRate: baseCarHourly,
          dailyRate: baseCarDaily,
          overtimeRatePerHour: Math.round(baseCarHourly * 1.5),
          gracePeriodMinutes: 15,
        },
        {
          facilityId: f.id,
          vehicleCategory: 'SUV',
          hourlyRate: Math.round(baseCarHourly * 1.25),
          dailyRate: Math.round(baseCarDaily * 1.25),
          overtimeRatePerHour: Math.round(baseCarHourly * 1.8),
          gracePeriodMinutes: 15,
        },
        {
          facilityId: f.id,
          vehicleCategory: 'VAN',
          hourlyRate: Math.round(baseCarHourly * 1.5),
          dailyRate: Math.round(baseCarDaily * 1.5),
          overtimeRatePerHour: Math.round(baseCarHourly * 2.0),
          gracePeriodMinutes: 15,
        },
        {
          facilityId: f.id,
          vehicleCategory: 'TRUCK',
          hourlyRate: Math.round(baseCarHourly * 2.0),
          dailyRate: Math.round(baseCarDaily * 2.0),
          overtimeRatePerHour: Math.round(baseCarHourly * 2.5),
          gracePeriodMinutes: 15,
        },
      ],
    });
  }

  // 6. Create Individual Slots for Facility 1 (Indiranagar)
  // Demonstrating Available (green), Occupied (red), Reserved (amber), Maintenance (grey)
  const slotData = [];
  for (let i = 1; i <= 24; i++) {
    const num = i < 10 ? `0${i}` : `${i}`;
    let operationalStatus = 'AVAILABLE';
    let vehicleCat = i <= 4 ? 'MOTORCYCLE' : i <= 18 ? 'CAR' : 'SUV';

    if (i === 2) operationalStatus = 'OCCUPIED';
    else if (i === 3) operationalStatus = 'OCCUPIED';
    else if (i === 5) operationalStatus = 'RESERVED';
    else if (i === 6) operationalStatus = 'RESERVED';
    else if (i === 12) operationalStatus = 'MAINTENANCE';

    slotData.push({
      facilityId: facility1.id,
      slotNumber: `A${num}`,
      vehicleCategory: vehicleCat,
      operationalStatus,
      floorLevel: i <= 12 ? 'Ground Floor' : '1st Floor',
    });
  }
  await prisma.parkingSlot.createMany({ data: slotData });

  // Slots for Facility 2
  const slotData2 = [];
  for (let i = 1; i <= 20; i++) {
    const num = i < 10 ? `0${i}` : `${i}`;
    let operationalStatus = i === 1 || i === 4 ? 'OCCUPIED' : i === 7 ? 'RESERVED' : 'AVAILABLE';
    slotData2.push({
      facilityId: facility2.id,
      slotNumber: `B${num}`,
      vehicleCategory: i <= 4 ? 'MOTORCYCLE' : 'CAR',
      operationalStatus,
      floorLevel: 'Ground Floor',
    });
  }
  await prisma.parkingSlot.createMany({ data: slotData2 });

  // Slots for Facility 3
  const slotData3 = [];
  for (let i = 1; i <= 30; i++) {
    const num = i < 10 ? `0${i}` : `${i}`;
    let operationalStatus = i <= 3 ? 'OCCUPIED' : i === 8 ? 'RESERVED' : i === 20 ? 'MAINTENANCE' : 'AVAILABLE';
    slotData3.push({
      facilityId: facility3.id,
      slotNumber: `M${num}`,
      vehicleCategory: i <= 6 ? 'MOTORCYCLE' : i <= 24 ? 'CAR' : 'SUV',
      operationalStatus,
      floorLevel: i <= 15 ? 'Basement 1' : 'Basement 2',
    });
  }
  await prisma.parkingSlot.createMany({ data: slotData3 });

  // Slots for Facility 4
  const slotData4 = [];
  for (let i = 1; i <= 25; i++) {
    const num = i < 10 ? `0${i}` : `${i}`;
    let operationalStatus = i === 2 || i === 5 ? 'OCCUPIED' : 'AVAILABLE';
    slotData4.push({
      facilityId: facility4.id,
      slotNumber: `BKC-${num}`,
      vehicleCategory: i <= 4 ? 'MOTORCYCLE' : i <= 20 ? 'CAR' : 'SUV',
      operationalStatus,
      floorLevel: 'Level 1',
    });
  }
  await prisma.parkingSlot.createMany({ data: slotData4 });

  // 7. Seed Active & Historical Bookings, Tickets with Real QR Codes
  const slotA02 = await prisma.parkingSlot.findUnique({
    where: { facilityId_slotNumber: { facilityId: facility1.id, slotNumber: 'A02' } },
  });

  const slotA05 = await prisma.parkingSlot.findUnique({
    where: { facilityId_slotNumber: { facilityId: facility1.id, slotNumber: 'A05' } },
  });

  // Active checked-in booking on A02
  const booking1Ref = 'BK-20261012-7821';
  const qr1Payload = JSON.stringify({ tkt: 'SP-1012-7821', tok: 'tok_demo_active_01', ref: booking1Ref, fac: facility1.id });
  const qr1DataUrl = await QRCode.toDataURL(qr1Payload, { errorCorrectionLevel: 'H', width: 300 });

  const activeBooking = await prisma.booking.create({
    data: {
      bookingRef: booking1Ref,
      userId: driverUser.id,
      facilityId: facility1.id,
      vehicleId: carVehicle.id,
      assignedSlotId: slotA02?.id,
      startTime: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      expectedEndTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
      actualCheckInTime: new Date(Date.now() - 110 * 60 * 1000),
      status: 'CHECKED_IN',
      vehicleType: 'SUV',
      vehiclePlate: 'KA 03 MX 8492',
      subtotal: 250.0,
      taxAmount: 12.5,
      totalAmount: 262.5,
      paymentStatus: 'COMPLETED',
      paymentMethod: 'UPI_QR',
      ticket: {
        create: {
          ticketNumber: 'SP-1012-7821',
          qrToken: 'tok_demo_active_01',
          qrCodeDataUrl: qr1DataUrl,
          status: 'ACTIVE',
        },
      },
      payments: {
        create: {
          amount: 262.5,
          currency: 'INR',
          paymentMethod: 'UPI_QR',
          gatewayTxnRef: 'UPI-REF-89472910',
          paymentStatus: 'SUCCESS',
          receiptNumber: 'RCPT-20261012-7821',
        },
      },
      checkRecords: {
        create: {
          eventType: 'CHECK_IN',
          timestamp: new Date(Date.now() - 110 * 60 * 1000),
          authorizedStaffId: caretakerUser.id,
          remarks: 'Vehicle verified at Entrance Gate A',
        },
      },
    },
  });

  if (slotA02) {
    await prisma.parkingSlot.update({
      where: { id: slotA02.id },
      data: { currentBookingId: activeBooking.id },
    });
  }

  // Upcoming confirmed booking on A05
  const booking2Ref = 'BK-20261012-9904';
  const qr2Payload = JSON.stringify({ tkt: 'SP-1012-9904', tok: 'tok_demo_conf_02', ref: booking2Ref, fac: facility1.id });
  const qr2DataUrl = await QRCode.toDataURL(qr2Payload, { errorCorrectionLevel: 'H', width: 300 });

  await prisma.booking.create({
    data: {
      bookingRef: booking2Ref,
      userId: driverUser.id,
      facilityId: facility1.id,
      vehicleId: bikeVehicle.id,
      assignedSlotId: slotA05?.id,
      startTime: new Date(Date.now() + 30 * 60 * 1000), // in 30 mins
      expectedEndTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
      status: 'CONFIRMED',
      vehicleType: 'MOTORCYCLE',
      vehiclePlate: 'KA 05 AB 1234',
      subtotal: 80.0,
      taxAmount: 4.0,
      totalAmount: 84.0,
      paymentStatus: 'COMPLETED',
      paymentMethod: 'ONLINE_GATEWAY',
      ticket: {
        create: {
          ticketNumber: 'SP-1012-9904',
          qrToken: 'tok_demo_conf_02',
          qrCodeDataUrl: qr2DataUrl,
          status: 'ACTIVE',
        },
      },
      payments: {
        create: {
          amount: 84.0,
          currency: 'INR',
          paymentMethod: 'ONLINE_GATEWAY',
          gatewayTxnRef: 'RZP-PAY-9812401',
          paymentStatus: 'SUCCESS',
          receiptNumber: 'RCPT-20261012-9904',
        },
      },
    },
  });

  // Completed historical booking with Review
  const booking3Ref = 'BK-20261010-4412';
  const completedBooking = await prisma.booking.create({
    data: {
      bookingRef: booking3Ref,
      userId: driverUser.id,
      facilityId: facility1.id,
      vehicleId: carVehicle.id,
      startTime: new Date(Date.now() - 48 * 60 * 60 * 1000),
      expectedEndTime: new Date(Date.now() - 45 * 60 * 60 * 1000),
      actualCheckInTime: new Date(Date.now() - 48 * 60 * 60 * 1000),
      actualCheckOutTime: new Date(Date.now() - 45 * 60 * 60 * 1000),
      status: 'COMPLETED',
      vehicleType: 'SUV',
      vehiclePlate: 'KA 03 MX 8492',
      subtotal: 187.5,
      taxAmount: 9.38,
      totalAmount: 196.88,
      paymentStatus: 'COMPLETED',
      paymentMethod: 'UPI_QR',
      ticket: {
        create: {
          ticketNumber: 'SP-1010-4412',
          qrToken: 'tok_demo_comp_03',
          status: 'USED',
        },
      },
      payments: {
        create: {
          amount: 196.88,
          currency: 'INR',
          paymentMethod: 'UPI_QR',
          gatewayTxnRef: 'UPI-PAID-44120',
          paymentStatus: 'SUCCESS',
          receiptNumber: 'RCPT-20261010-4412',
        },
      },
      checkRecords: {
        createMany: {
          data: [
            {
              eventType: 'CHECK_IN',
              timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000),
              authorizedStaffId: caretakerUser.id,
              remarks: 'Initial check-in verified',
            },
            {
              eventType: 'CHECK_OUT',
              timestamp: new Date(Date.now() - 45 * 60 * 60 * 1000),
              authorizedStaffId: caretakerUser.id,
              remarks: 'Checkout completed successfully',
            },
          ],
        },
      },
    },
  });

  // 8. Verified Reviews
  await prisma.review.create({
    data: {
      userId: driverUser.id,
      facilityId: facility1.id,
      bookingId: completedBooking.id,
      rating: 5,
      comment: 'Super seamless experience! Booked on my phone, drove straight to Indiranagar, scanned the QR code with Amit the caretaker, and parked in bay A02 with zero hassle. Will definitely use SmartPark again.',
      moderationStatus: 'APPROVED',
    },
  });

  // Completed booking 2 for Facility 3
  const booking4Ref = 'BK-20261008-5521';
  const completedBooking2 = await prisma.booking.create({
    data: {
      bookingRef: booking4Ref,
      userId: driverUser.id,
      facilityId: facility3.id,
      vehicleId: carVehicle.id,
      startTime: new Date(Date.now() - 96 * 60 * 60 * 1000),
      expectedEndTime: new Date(Date.now() - 92 * 60 * 60 * 1000),
      actualCheckInTime: new Date(Date.now() - 96 * 60 * 60 * 1000),
      actualCheckOutTime: new Date(Date.now() - 92 * 60 * 60 * 1000),
      status: 'COMPLETED',
      vehicleType: 'CAR',
      vehiclePlate: 'KA 03 MX 8492',
      subtotal: 160.0,
      taxAmount: 8.0,
      totalAmount: 168.0,
      paymentStatus: 'COMPLETED',
      paymentMethod: 'ONLINE_GATEWAY',
      ticket: {
        create: {
          ticketNumber: 'SP-1008-5521',
          qrToken: 'tok_demo_comp_04',
          status: 'USED',
        },
      },
    },
  });

  await prisma.review.create({
    data: {
      userId: driverUser.id,
      facilityId: facility3.id,
      bookingId: completedBooking2.id,
      rating: 5,
      comment: 'Prime location right next to MG Road Metro. Underground parking is cool, clean, and well-guarded.',
      moderationStatus: 'APPROVED',
    },
  });

  // 9. Driver Notification
  await prisma.notification.createMany({
    data: [
      {
        userId: driverUser.id,
        title: 'Active Parking Session',
        message: 'Your vehicle KA 03 MX 8492 is currently parked in Slot A02 at Indiranagar Automated Parking.',
        type: 'CHECK_IN',
        isRead: false,
      },
      {
        userId: driverUser.id,
        title: 'Upcoming Reservation in 30 mins',
        message: 'Your upcoming reservation at Indiranagar Parking starts soon. Bay A05 is ready for your motorcycle.',
        type: 'BOOKING',
        isRead: false,
      },
    ],
  });

  console.log('--- SmartPark Database Seeding Completed Successfully! ---');
  console.log('Demo Credentials:');
  console.log('Driver:    driver@smartpark.com    / SmartPark@2026');
  console.log('Provider:  owner@smartpark.com     / SmartPark@2026');
  console.log('Caretaker: caretaker@smartpark.com / SmartPark@2026');
  console.log('Admin:     admin@smartpark.com     / SmartPark@2026');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
