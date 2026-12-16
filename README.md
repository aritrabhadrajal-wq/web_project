# SmartPark — Intelligent Smart Parking Automation Platform

SmartPark is a full-stack, database-driven smart parking discovery, booking, and operations management platform. It connects drivers with verified parking facilities and allows parking facility owners and on-site caretakers to manage operations with real-time slot synchronization.

---

## 🌟 Key Features

### 🚗 For Drivers
- **Intelligent Discovery**: Search parking facilities by landmark, city, locality, or GPS coordinates.
- **Interactive Maps & Routing**: Stored verified coordinates with driving directions to entrance gates and walking paths to destination venues.
- **Live Availability (SSE)**: Instant real-time bay availability counters synchronized via Server-Sent Events.
- **Bay Visualizer**: Select individual parking bays (e.g., A01, A02) with color-coded operational statuses (Green: Available, Red: Occupied, Amber: Reserved, Grey: Maintenance).
- **Digital QR Entry Pass**: Cryptographically tamper-proof numbered tickets (`SP-XXXXXXXX-XXXX`) with high-resolution QR codes.
- **Flexible Payments**: Indian UPI QR code intent deep-linking, online gateway sandbox integration, and cash-at-gate recording.
- **Verified Customer Reviews**: Rate (1-5 stars) and comment on completed parking sessions.

### 🏢 For Parking Providers (Facility Owners)
- **Unified Facility Console**: Manage facility details, coordinates, operating hours, and photo galleries.
- **Dynamic Pricing Engine**: Hourly and daily rates by vehicle tier (Motorcycle, Scooter, Car, SUV, Van, Truck), grace periods (15 mins), and overtime multipliers.
- **Live Occupancy Analytics**: Real-time bay occupancy breakdown, today's check-ins, departures, and gross revenue.
- **Slot Maintenance Control**: Toggle bays between Available and Maintenance holds with 1 click.
- **CSV Financial Export**: Export full operations and financial ledger to CSV.

### 🎫 For On-Site Caretakers
- **Mobile-Friendly Gate Terminal**: Rapid lookup of bookings by ticket number, QR token, or booking reference.
- **1-Click Check-In**: Atomic database transaction records arrival timestamp, marks bay `OCCUPIED`, logs staff member, and broadcasts live capacity.
- **1-Click Checkout**: Calculates duration, checks grace periods, applies overtime charges, releases bay to `AVAILABLE`, and issues departure receipts.
- **Gate Manifests**: Separate live queues for expected arrivals today and vehicles currently parked inside.

### 🛡️ For Platform Administrators
- Platform KPI monitoring (total volume, drivers, providers, active facilities).
- Facility approval queue and moderation.
- Verified customer reviews moderation.
- Immutable platform audit log inspector.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS, React Router 7, Google Maps JavaScript API (Places and Routes), Lucide Icons, Canvas Confetti |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, Server-Sent Events (SSE), JSON Web Tokens (JWT), Bcrypt, QRCode, Zod |
| **Database** | SQLite (zero-config local dev: `dev.db`) / PostgreSQL (production ready with Prisma) |
| **Testing** | Vitest (unit & end-to-end integration test suite) |

---

## 🚀 Quick Start Guide

### Google Maps setup
Create a Google Maps Platform API key and put it in `client/.env`:
```env
VITE_GOOGLE_MAPS_API_KEY=your_browser_api_key
```

Enable billing and the **Maps JavaScript API**, **Places API (New)**, and **Routes API** in the associated Google Cloud project. Restrict the key to your deployed website's HTTP referrers (including local development origins as needed) and restrict API access to those three APIs. This key is necessarily visible to browsers; do not use a server-side secret key here.

### 1. Prerequisites
- **Node.js** v18+ (tested on Node.js v26.8.1)
- **npm** v9+

### 2. Installation
Install all dependencies across root, backend server, and frontend client:
```bash
npm run install:all
```

### 3. Database Setup & Seeding
Push the Prisma schema to the database and seed realistic Indian parking facilities, slots, caretakers, and demo bookings:
```bash
# Push schema
cd server && npx prisma db push

# Run seed script
npm run prisma:seed
```

### 4. Run Development Servers
Start both the backend API server (port 5000) and the Vite frontend (port 5173) concurrently:
```bash
npm run dev
```

- **Frontend Client**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5000/api](http://localhost:5000/api)
- **API Health**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- **SSE Stream**: [http://localhost:5000/sse/stream](http://localhost:5000/sse/stream)

---

## 🔑 Demo Personas & Credentials

The application includes an **instant 1-click Demo Switcher** in the top navigation bar, allowing immediate switching between roles without typing passwords:

| Persona | Email | Password | Role | Features |
|---|---|---|---|---|
| **Rahul Sharma** | `driver@smartpark.com` | `SmartPark@2026` | `DRIVER` | Search, Reserve, Active Tickets, QR Passes, Receipts |
| **Priya Patel** | `owner@smartpark.com` | `SmartPark@2026` | `PARKING_OWNER` | Occupancy Analytics, Revenue, Bay Maintenance, CSV Export |
| **Amit Verma** | `caretaker@smartpark.com` | `SmartPark@2026` | `CARETAKER` | Gate Terminal, QR Ticket Verification, 1-Click Check-In/Out |
| **Vikram Malhotra** | `admin@smartpark.com` | `SmartPark@2026` | `ADMIN` | Super Admin, Audit Logs, Moderation, Platform KPIs |

---

## 🧪 Running Automated Tests

Run the full suite of unit and end-to-end integration tests:
```bash
npm test
```
The test suite covers:
- Server-side hourly, daily, and overtime pricing calculations with 15-minute grace period.
- Cryptographic ticket generation and base64 QR code encoding.
- Complete end-to-end user journey: Search -> Booking -> Ticket Verification -> Atomic Check-In -> Atomic Check-Out & Slot Release -> Review Submission.

---

## 📂 Project Architecture

```
web_project/
├── client/                     # Vite + React + TypeScript + Tailwind Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/         # Navbar, Footer
│   │   │   ├── maps/           # SmartMap, DirectionsPanel
│   │   │   ├── parking/        # ParkingCard, ParkingFilters, BayVisualizer
│   │   │   ├── booking/        # BookingModal
│   │   │   └── ticket/         # TicketModal (QR code display & print)
│   │   ├── context/            # AuthContext with 1-click demo persona switch
│   │   ├── pages/              # Landing, FindParking, FacilityDetails, Dashboards
│   │   ├── services/           # Typed API Client & SSE Client
│   │   ├── types/              # Comprehensive TypeScript interfaces
│   │   ├── App.tsx             # Protected routes and routing layout
│   │   └── index.css           # Design tokens, print styles, Leaflet overrides
│   └── package.json
├── server/                     # Node.js + Express + Prisma REST API Backend
│   ├── prisma/
│   │   ├── schema.prisma       # 15 normalized entities with relations & indexes
│   │   └── seed.ts             # Rich seed script with real Indian facilities
│   ├── src/
│   │   ├── config/             # Environment & Prisma client instance
│   │   ├── controllers/        # Auth, Facility, Slot, Booking, CheckInOut, Review, Dashboard
│   │   ├── middleware/         # JWT Auth, Role Guard, Error Handler
│   │   ├── routes/             # REST API routes
│   │   ├── services/           # Pricing, Ticket, Payment, SSE Hub
│   │   └── server.ts           # Express server entry point
│   ├── tests/                  # Pricing, Ticket & E2E integration tests
│   └── package.json
├── package.json                # Workspace scripts (dev, test, seed, build)
└── README.md                   # Complete architectural and deployment manual
```

---

## 🌐 External Configurations & Production Deployment

### 1. Database Connection (PostgreSQL)
To run with PostgreSQL in production, update `server/.env`:
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/smartpark?schema=public"
```
And change `provider = "postgresql"` in `server/prisma/schema.prisma`, then run:
```bash
npx prisma migrate deploy
```

### 2. Google Maps API Key
To enable live Google Cloud Maps tiles and Google Places Autocomplete:
- Set `VITE_GOOGLE_MAPS_API_KEY=your_key_here` in `client/.env`.
- When unset, SmartPark automatically runs on its high-fidelity interactive Leaflet & OpenStreetMap engine with verified landmark coordinates.

### 3. Production Build
```bash
npm run build
```
This builds the TypeScript backend (`server/dist`) and bundles the optimized frontend (`client/dist`).
