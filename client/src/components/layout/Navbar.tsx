import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Car,
  Compass,
  LayoutDashboard,
  ShieldCheck,
  UserCheck,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Bell,
  Sparkles,
} from 'lucide-react';
import { UserRole } from '../../types';

interface NavbarProps {
  onOpenAuthModal: (mode: 'login' | 'register') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuthModal }) => {
  const { user, isAuthenticated, logout, loginAsDemo } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleDemoSwitch = async (role: UserRole) => {
    await loginAsDemo(role);
    setDemoMenuOpen(false);
    setMobileMenuOpen(false);
    if (role === 'DRIVER') navigate('/dashboard/driver');
    else if (role === 'PARKING_OWNER') navigate('/dashboard/provider');
    else if (role === 'CARETAKER') navigate('/dashboard/caretaker');
    else if (role === 'ADMIN') navigate('/dashboard/admin');
  };

  const getDashboardLink = () => {
    if (!user) return '/find';
    switch (user.role) {
      case 'DRIVER': return '/dashboard/driver';
      case 'PARKING_OWNER': return '/dashboard/provider';
      case 'CARETAKER': return '/dashboard/caretaker';
      case 'ADMIN': return '/dashboard/admin';
      default: return '/dashboard/driver';
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'DRIVER':
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-xs font-semibold">Driver</span>;
      case 'PARKING_OWNER':
        return <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full text-xs font-semibold">Provider</span>;
      case 'CARETAKER':
        return <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full text-xs font-semibold">Caretaker</span>;
      case 'ADMIN':
        return <span className="bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full text-xs font-semibold">Admin</span>;
      default:
        return null;
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <span className="font-extrabold text-xl tracking-tight">P</span>
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-emerald-600 transition-colors">
                Smart<span className="text-emerald-600">Park</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                PRO
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link
              to="/find"
              className={`flex items-center space-x-1.5 text-sm font-medium transition-colors ${
                location.pathname === '/find'
                  ? 'text-emerald-600 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Find Parking</span>
            </Link>

            {isAuthenticated && (
              <Link
                to={getDashboardLink()}
                className={`flex items-center space-x-1.5 text-sm font-medium transition-colors ${
                  location.pathname.startsWith('/dashboard')
                    ? 'text-emerald-600 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            )}

            {/* Quick Demo Role Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setDemoMenuOpen(!demoMenuOpen)}
                className="flex items-center space-x-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
                title="Switch demo persona instantly"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Demo Switcher</span>
                <ChevronDown className="w-3 h-3 ml-0.5" />
              </button>

              {demoMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                  onMouseLeave={() => setDemoMenuOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Instant Demo Switch
                  </div>
                  <button
                    onClick={() => handleDemoSwitch('DRIVER')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span className="flex items-center space-x-2">
                      <Car className="w-4 h-4 text-emerald-600" />
                      <span>Rahul (Driver)</span>
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Active</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('PARKING_OWNER')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span className="flex items-center space-x-2">
                      <LayoutDashboard className="w-4 h-4 text-indigo-600" />
                      <span>Priya (Provider)</span>
                    </span>
                    <span className="text-[10px] bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded">Owner</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('CARETAKER')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span className="flex items-center space-x-2">
                      <UserCheck className="w-4 h-4 text-amber-600" />
                      <span>Amit (Caretaker)</span>
                    </span>
                    <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Terminal</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('ADMIN')}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span className="flex items-center space-x-2">
                      <ShieldCheck className="w-4 h-4 text-purple-600" />
                      <span>Vikram (Admin)</span>
                    </span>
                    <span className="text-[10px] bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">Full</span>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* User Profile or Login/Register */}
          <div className="hidden md:flex items-center space-x-3">
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center space-x-3 p-1.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm border border-slate-300">
                    {user.name.charAt(0)}
                  </div>
                  <div className="text-left text-xs">
                    <div className="font-semibold text-slate-900 leading-tight">{user.name}</div>
                    <div className="text-slate-500">{getRoleBadge(user.role)}</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-semibold text-slate-900">{user.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>
                    <Link
                      to={getDashboardLink()}
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Open Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center space-x-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onOpenAuthModal('login')}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => onOpenAuthModal('register')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-600/30 transition-all hover:scale-[1.02]"
                >
                  Register
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              onClick={() => handleDemoSwitch('DRIVER')}
              className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded font-semibold"
            >
              Demo
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <Link
            to="/find"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base font-semibold text-slate-800 hover:text-emerald-600"
          >
            Find Parking
          </Link>
          {isAuthenticated && (
            <Link
              to={getDashboardLink()}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-semibold text-slate-800 hover:text-emerald-600"
            >
              My Dashboard ({user?.role})
            </Link>
          )}

          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Switch Demo Persona</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleDemoSwitch('DRIVER')}
                className="p-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-left hover:border-emerald-500"
              >
                🚗 Driver (Rahul)
              </button>
              <button
                onClick={() => handleDemoSwitch('PARKING_OWNER')}
                className="p-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-left hover:border-indigo-500"
              >
                🏢 Provider (Priya)
              </button>
              <button
                onClick={() => handleDemoSwitch('CARETAKER')}
                className="p-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-left hover:border-amber-500"
              >
                🎫 Caretaker (Amit)
              </button>
              <button
                onClick={() => handleDemoSwitch('ADMIN')}
                className="p-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-left hover:border-purple-500"
              >
                🛡️ Admin (Vikram)
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col space-y-2">
            {isAuthenticated ? (
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 text-center text-sm font-semibold text-rose-600 bg-rose-50 rounded-lg"
              >
                Sign Out
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuthModal('login');
                  }}
                  className="w-full py-2.5 text-center text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuthModal('register');
                  }}
                  className="w-full py-2.5 text-center text-sm font-semibold text-white bg-emerald-600 rounded-lg"
                >
                  Create Account
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
