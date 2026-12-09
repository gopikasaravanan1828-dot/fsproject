import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Users,
  CalendarClock,
  CalendarDays,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { formatDateReadable, formatTime12h } from '../../utils/formatters';

export const AdminDashboard = () => {
  const { lastEvent } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (
      lastEvent?.type === 'booking:created' ||
      lastEvent?.type === 'booking:updated'
    ) {
      fetchDashboard();
    }
  }, [lastEvent, fetchDashboard]);

  if (loading) return <LoadingSpinner text="Loading admin analytics..." />;

  const stats = data?.stats || {};
  const dailyTrends = data?.dailyTrends || [];
  const monthlyTrends = data?.monthlyTrends || [];
  const statusDistribution = (data?.statusDistribution || []).filter((s) => s.value > 0);
  const recentBookings = data?.recentBookings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time booking metrics, trends, and incoming appointment requests.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/availability"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            + Add Availability
          </Link>
          <Link
            to="/admin/inbox"
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Open Inbox ({stats.pendingBookings || 0})
          </Link>
        </div>
      </div>

      {/* 8 Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Bookings"
          value={stats.totalBookings || 0}
          icon={Calendar}
          color="indigo"
        />
        <StatCard
          title="Pending Requests"
          value={stats.pendingBookings || 0}
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Approved Bookings"
          value={stats.approvedBookings || 0}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Rejected Bookings"
          value={stats.rejectedBookings || 0}
          icon={XCircle}
          color="rose"
        />
        <StatCard
          title="Cancelled Bookings"
          value={stats.cancelledBookings || 0}
          icon={Ban}
          color="slate"
        />
        <StatCard
          title="Registered Users"
          value={stats.totalUsers || 0}
          icon={Users}
          color="sky"
        />
        <StatCard
          title="Today's Appointments"
          value={stats.todaysAppointments || 0}
          icon={CalendarClock}
          color="indigo"
        />
        <StatCard
          title="Upcoming Appointments"
          value={stats.upcomingAppointments || 0}
          icon={CalendarDays}
          color="emerald"
        />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Daily Booking Trends (Last 14 Days)
          </h2>
          <div className="h-64">
            {dailyTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No booking data in the last 14 days yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total"
                    stroke="#4f46e5"
                    fill="#e0e7ff"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="approved"
                    name="Approved"
                    stroke="#10b981"
                    fill="#d1fae5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Status Distribution
          </h2>
          <div className="h-64">
            {statusDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No bookings recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {statusDistribution.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Trends & Recent Requests */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">Monthly Booking Volume</h2>
          <div className="h-64">
            {monthlyTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No monthly trends yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Total" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Booking Requests</h2>
            <Link
              to="/admin/inbox"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View Inbox <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No booking requests yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((b) => (
                <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {b.userName} — <span className="font-normal text-slate-600">{b.service}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateReadable(b.date)} • {formatTime12h(b.startTime)}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
