import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Phone, Mail, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 text-sm border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-extrabold text-lg">
                P
              </div>
              <span className="font-extrabold text-xl text-white tracking-tight">
                Smart<span className="text-emerald-500">Park</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Intelligent parking discovery, real-time bay booking, automated check-in with digital tickets, and unified facility management.
            </p>
            <div className="flex items-center space-x-2 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Parking Guarantee</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/find" className="hover:text-white transition-colors">Find Nearby Parking</Link></li>
              <li><Link to="/dashboard/driver" className="hover:text-white transition-colors">Driver Passes & Tickets</Link></li>
              <li><Link to="/dashboard/provider" className="hover:text-white transition-colors">List Your Parking Facility</Link></li>
              <li><Link to="/dashboard/caretaker" className="hover:text-white transition-colors">Caretaker Terminal</Link></li>
            </ul>
          </div>

          {/* Features */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Capabilities</h4>
            <ul className="space-y-2 text-xs">
              <li><span className="text-slate-400">Live Bay Availability & SSE</span></li>
              <li><span className="text-slate-400">Tamper-proof QR Pass Verification</span></li>
              <li><span className="text-slate-400">Automated Check-in / Checkout</span></li>
              <li><span className="text-slate-400">UPI QR & Gateway Settlement</span></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Contact & Help</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>+91 80 4123 9000 (24x7 Helpline)</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-3.5 h-3.5 text-emerald-400" />
                <span>support@smartpark.in</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bangalore • Mumbai • Delhi</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SmartPark Technologies Pvt Ltd. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 sm:mt-0">
            <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-400 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-400 cursor-pointer">Security Standards</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
