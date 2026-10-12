import React from 'react';
import { Booking } from '../../types';
import {
  X,
  Printer,
  QrCode,
  CheckCircle2,
  Car,
  Clock,
  MapPin,
  ShieldCheck,
  Download,
  Share2,
} from 'lucide-react';

interface TicketModalProps {
  booking: any;
  isOpen: boolean;
  onClose: () => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({ booking, isOpen, onClose }) => {
  if (!isOpen || !booking) return null;

  const ticket = booking.ticket;
  const qrUrl = ticket?.qrCodeDataUrl;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Accent & Branding */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center font-extrabold text-sm">
              P
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight">SmartPark Digital Pass</span>
              <span className="text-[10px] block opacity-80">Official Entry Ticket</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ticket Body */}
        <div className="p-6 space-y-5">
          {/* Status Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <span className="text-xs font-bold text-emerald-900 block">Reservation Confirmed</span>
                <span className="text-[11px] text-emerald-700">Scan at entrance barrier</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-white px-2.5 py-1 rounded-lg border border-emerald-300 text-slate-800">
              {ticket?.ticketNumber || 'SP-VERIFIED'}
            </span>
          </div>

          {/* QR Code Presentation */}
          <div className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Ticket QR Code"
                className="w-48 h-48 rounded-xl shadow-md border-4 border-white bg-white"
              />
            ) : (
              <div className="w-48 h-48 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400">
                <QrCode className="w-16 h-16" />
              </div>
            )}
            <p className="text-[11px] font-mono text-slate-500 mt-2 text-center">
              Booking Ref: <span className="font-bold text-slate-800">{booking.bookingRef}</span>
            </p>
          </div>

          {/* Key Ticket Details Grid */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
            <div className="flex justify-between items-start">
              <span className="text-slate-500">Facility</span>
              <span className="font-bold text-slate-900 text-right max-w-[200px] truncate">
                {booking.facilityName || booking.facility?.name}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500">Assigned Bay</span>
              <span className="font-extrabold text-sm px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200">
                {booking.assignedSlotNumber || booking.assignedSlot?.slotNumber || 'General Bay'}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500">Vehicle</span>
              <span className="font-mono font-bold text-slate-800">
                {booking.vehiclePlate || booking.vehicle?.licensePlate || 'Registered Vehicle'} (
                {booking.vehicleType})
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500">Valid From</span>
              <span className="font-semibold text-slate-800">
                {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })},{' '}
                {new Date(booking.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500">Valid Until</span>
              <span className="font-semibold text-slate-800">
                {new Date(booking.expectedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })},{' '}
                {new Date(booking.expectedEndTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </span>
            </div>

            <div className="border-t border-slate-200 pt-2 flex justify-between items-center font-bold">
              <span className="text-slate-700">Total Paid / Due</span>
              <span className="text-sm font-extrabold text-slate-900">
                ₹{Number(booking.totalAmount).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            <button
              onClick={handlePrint}
              className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors flex items-center justify-center space-x-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center"
            >
              <span>Done</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
