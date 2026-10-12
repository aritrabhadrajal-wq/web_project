import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  ShieldCheck,
  Users,
  Building2,
  DollarSign,
  CheckCircle,
  AlertTriangle,
  FileText,
  Star,
  Activity,
  UserCheck,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    try {
      const res = await api.getAdminOverview();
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
    fetchAdminData();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentBookings = data?.recentBookings || [];
  const auditLogs = data?.auditLogs || [];
  const reviewsToModerate = data?.reviewsToModerate || [];

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-purple-100 text-purple-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                Platform Super Admin
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-semibold text-purple-700">All Systems Operational</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              System Control & Moderation
            </h1>
            <p className="text-xs text-slate-500">Security audit trails, facility moderation, and network activity</p>
          </div>
        </div>

        {/* Global KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Users</span>
              <Users className="w-5 h-5 text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.totalUsers || 0}</div>
            <p className="text-xs text-slate-500 mt-1">
              {stats.totalDrivers || 0} Drivers • {stats.totalProviders || 0} Providers
            </p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Facilities</span>
              <Building2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.totalFacilities || 0}</div>
            <p className="text-xs text-slate-500 mt-1">100% verified active</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Gross Bookings</span>
              <Activity className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.totalBookings || 0}</div>
            <p className="text-xs text-slate-500 mt-1">All time bookings created</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Platform Volume</span>
              <DollarSign className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-700">
              ₹{(stats.grossPlatformVolume || 0).toFixed(2)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Processed transactions</p>
          </div>
        </div>

        {/* Audit Log Inspector */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base flex items-center space-x-2">
                <FileText className="w-5 h-5 text-purple-600" />
                <span>Authoritative Audit Logs</span>
              </h3>
              <p className="text-xs text-slate-500">Immutable ledger of check-ins, overrides, and security events</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Target</th>
                  <th className="py-2.5 px-3">Payload Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {auditLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {log.actor?.name || 'System Daemon'} ({log.actor?.role || 'SYSTEM'})
                    </td>
                    <td className="py-2.5 px-3 font-bold text-emerald-700">{log.action}</td>
                    <td className="py-2.5 px-3 text-slate-600">{log.targetType}</td>
                    <td className="py-2.5 px-3 text-slate-500 truncate max-w-xs">{log.details || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Reviews Moderation Queue */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center space-x-2">
            <Star className="w-5 h-5 text-amber-500" />
            <span>Customer Review Moderation</span>
          </h3>

          <div className="divide-y divide-slate-100">
            {reviewsToModerate.map((rev: any) => (
              <div key={rev.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900">{rev.user?.name}</span>
                    <span className="text-slate-400">reviewed</span>
                    <span className="font-semibold text-emerald-700">{rev.facility?.name}</span>
                    <span className="text-amber-500 font-bold">★ {rev.rating}/5</span>
                  </div>
                  <p className="text-slate-600 mt-1">{rev.comment}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                  {rev.moderationStatus}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
