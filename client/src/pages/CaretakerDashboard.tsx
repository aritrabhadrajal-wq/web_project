import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { sseClient } from '../services/sse';
import confetti from 'canvas-confetti';
import {
  QrCode,
  Search,
  CheckCircle2,
  Clock,
  Car,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  MapPin,
  RefreshCw,
  LogOut,
} from 'lucide-react';

export const CaretakerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [ticketSearchInput, setTicketSearchInput] = useState('');
  const [verifiedTicket, setVerifiedTicket] = useState<any | null>(null);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchCaretakerData = async () => {
    try {
      const res = await api.getCaretakerOverview();
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaretakerData();
  }, []);

  // SSE real-time synchronization
  useEffect(() => {
    const unsub1 = sseClient.subscribe('checkin_completed', () => fetchCaretakerData());
    const unsub2 = sseClient.subscribe('checkout_completed', () => fetchCaretakerData());
    const unsub3 = sseClient.subscribe('availability_updated', () => fetchCaretakerData());

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, []);

  const handleSearchTicket = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ticketSearchInput.trim()) return;

    setSearchLoading(true);
    setSearchError(null);
    setStatusMessage(null);
    try {
      const res = await api.verifyTicket(ticketSearchInput.trim());
      if (res.success && res.data) {
        setVerifiedTicket(res.data);
      }
    } catch (err: any) {
      setSearchError(err.message || 'Ticket or booking reference not found.');
      setVerifiedTicket(null);
    } finally {
      setSearchLoading(false);
    }
  };

  const handlePerformCheckIn = async (identifier: string) => {
    setActionLoading(true);
    setStatusMessage(null);
    try {
      const res = await api.checkIn(identifier, 'Check-in verified at entrance barrier');
      if (res.success) {
        confetti({ particleCount: 60, spread: 60 });
        setStatusMessage(res.message);
        setVerifiedTicket(null);
        setTicketSearchInput('');
        fetchCaretakerData();
      }
    } catch (err: any) {
      alert(err.message || 'Check-in failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePerformCheckOut = async (identifier: string) => {
    setActionLoading(true);
    setStatusMessage(null);
    try {
      const res = await api.checkOut(identifier, 'Vehicle departed via gate exit');
      if (res.success) {
        setStatusMessage(res.message);
        setVerifiedTicket(null);
        setTicketSearchInput('');
        fetchCaretakerData();
      }
    } catch (err: any) {
      alert(err.message || 'Checkout failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const expectedArrivals = data?.expectedArrivals || [];
  const currentlyParked = data?.currentlyParked || [];
  const recentCompleted = data?.recentCompleted || [];

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header Terminal Card */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-amber-400 text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Gate Staff Terminal
              </span>
              <span className="text-xs text-emerald-400 font-semibold flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse mr-1" />
                Live Sync
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1">Caretaker: {user?.name}</h1>
            <p className="text-xs text-slate-400">Scan QR passes or search tickets for instant check-in & checkout</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-white/10 px-3.5 py-2 rounded-2xl text-center backdrop-blur-md">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">Expected</span>
              <span className="text-lg font-black text-amber-300">{expectedArrivals.length}</span>
            </div>
            <div className="bg-white/10 px-3.5 py-2 rounded-2xl text-center backdrop-blur-md">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">Inside</span>
              <span className="text-lg font-black text-rose-300">{currentlyParked.length}</span>
            </div>
          </div>
        </div>

        {/* Global Status Alert */}
        {statusMessage && (
          <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-2xl text-emerald-900 font-bold text-xs flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Rapid QR Pass / Ticket Number Input Box */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <QrCode className="w-5 h-5 text-emerald-600" />
              <span>Verify Ticket or QR Token</span>
            </h2>
            <span className="text-xs text-slate-400">Fast lookup</span>
          </div>

          <form onSubmit={handleSearchTicket} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ticketSearchInput}
                onChange={(e) => setTicketSearchInput(e.target.value)}
                placeholder="Scan QR token, enter Ticket No (e.g. SP-1012-7821), or Ref (BK-...)"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={searchLoading}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shrink-0"
            >
              {searchLoading ? 'Searching...' : 'Search Ticket'}
            </button>
          </form>

          {searchError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          {/* Quick Demo Pre-fills for Testing */}
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-500">
            <span>Quick Test Pre-fills:</span>
            <button
              type="button"
              onClick={() => {
                setTicketSearchInput('BK-20261012-7821');
                api.verifyTicket('BK-20261012-7821').then((r) => setVerifiedTicket(r.data));
              }}
              className="text-emerald-700 font-mono hover:underline bg-emerald-50 px-2 py-0.5 rounded"
            >
              Active: BK-20261012-7821
            </button>
            <button
              type="button"
              onClick={() => {
                setTicketSearchInput('SP-1012-9904');
                api.verifyTicket('SP-1012-9904').then((r) => setVerifiedTicket(r.data));
              }}
              className="text-indigo-700 font-mono hover:underline bg-indigo-50 px-2 py-0.5 rounded"
            >
              Upcoming: SP-1012-9904
            </button>
          </div>

          {/* Verified Ticket Action Panel */}
          {verifiedTicket && (
            <div className="bg-emerald-50/70 border-2 border-emerald-500 rounded-2xl p-5 space-y-4 animate-in fade-in">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">
                    Validated Ticket
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">{verifiedTicket.facility?.name}</h3>
                  <p className="text-xs text-slate-600">
                    Booking: <strong className="font-mono">{verifiedTicket.bookingRef}</strong> • Ticket: <strong className="font-mono">{verifiedTicket.ticket?.ticketNumber}</strong>
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Allocated Bay</span>
                  <span className="text-2xl font-black text-emerald-800">
                    {verifiedTicket.assignedSlot?.slotNumber || 'General'}
                  </span>
                </div>
              </div>

              {/* Details grid */}
              <div className="bg-white p-3 rounded-xl border border-emerald-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Driver</span>
                  <span className="font-bold text-slate-900">{verifiedTicket.user?.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Vehicle Plate</span>
                  <span className="font-mono font-bold text-slate-900">{verifiedTicket.vehiclePlate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Status</span>
                  <span className="font-bold text-emerald-700 uppercase">{verifiedTicket.status}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Paid Amount</span>
                  <span className="font-black text-slate-900">₹{verifiedTicket.totalAmount}</span>
                </div>
              </div>

              {/* Action Trigger Buttons */}
              <div className="flex gap-2 pt-2">
                {verifiedTicket.status === 'CONFIRMED' && (
                  <button
                    onClick={() => handlePerformCheckIn(verifiedTicket.bookingRef)}
                    disabled={actionLoading}
                    className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Confirm Entry (Check-In to Bay {verifiedTicket.assignedSlot?.slotNumber})</span>
                  </button>
                )}

                {verifiedTicket.status === 'CHECKED_IN' && (
                  <button
                    onClick={() => handlePerformCheckOut(verifiedTicket.bookingRef)}
                    disabled={actionLoading}
                    className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Complete Departure (Checkout & Release Bay)</span>
                  </button>
                )}

                {verifiedTicket.status === 'COMPLETED' && (
                  <div className="w-full text-center py-2 bg-slate-100 rounded-xl text-xs text-slate-500 font-semibold">
                    This session is already completed and checked out.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Vehicles Currently Inside (Checked In) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-base flex items-center space-x-2">
              <Car className="w-5 h-5 text-rose-500" />
              <span>Vehicles Currently Parked Inside ({currentlyParked.length})</span>
            </h3>
            <span className="text-xs text-slate-400">1-Click Checkout</span>
          </div>

          {currentlyParked.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No vehicles currently inside.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {currentlyParked.map((b: any) => (
                <div key={b.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-extrabold text-slate-900 text-sm">
                        {b.vehiclePlate || 'Vehicle'}
                      </span>
                      <span className="font-bold px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 text-[10px]">
                        Bay {b.assignedSlot?.slotNumber}
                      </span>
                    </div>
                    <p className="text-slate-500 mt-0.5">
                      Driver: {b.user?.name} ({b.user?.phone}) • Entered:{' '}
                      {b.actualCheckInTime ? new Date(b.actualCheckInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Earlier'}
                    </p>
                  </div>

                  <button
                    onClick={() => handlePerformCheckOut(b.bookingRef)}
                    disabled={actionLoading}
                    className="py-2 px-3.5 bg-slate-900 hover:bg-rose-600 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1"
                  >
                    <span>Check Out</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Expected Arrivals Today */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-base flex items-center space-x-2">
              <Clock className="w-5 h-5 text-amber-500" />
              <span>Expected Arrivals Today ({expectedArrivals.length})</span>
            </h3>
            <span className="text-xs text-slate-400">1-Click Fast Entry</span>
          </div>

          {expectedArrivals.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No more incoming arrivals scheduled for today.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {expectedArrivals.map((b: any) => (
                <div key={b.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-extrabold text-slate-900 text-sm">
                        {b.vehiclePlate || 'Vehicle'}
                      </span>
                      <span className="font-bold px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[10px]">
                        Reserved Bay {b.assignedSlot?.slotNumber}
                      </span>
                    </div>
                    <p className="text-slate-500 mt-0.5">
                      Driver: {b.user?.name} • Expected:{' '}
                      {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <button
                    onClick={() => handlePerformCheckIn(b.bookingRef)}
                    disabled={actionLoading}
                    className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center space-x-1"
                  >
                    <span>Confirm Entry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
