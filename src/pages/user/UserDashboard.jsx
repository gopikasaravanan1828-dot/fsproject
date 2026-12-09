import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarPlus,
  BellRing,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EmptyState } from '../../components/EmptyState';
import { formatDateReadable, formatTime12h, getTodayISO } from '../../utils/formatters';

export const UserDashboard = () => {
  const { user } = useAuth();
  const { lastEvent } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings/my-bookings');
      setBookings(data.bookings || []);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    if (lastEvent?.type === 'booking:updated' || lastEvent?.type === 'notification:new') {
      fetchBookings();
    }
  }, [lastEvent, fetchBookings]);

  if (loading) return <LoadingSpinner text="Loading your dashboard..." />;

  const today = getTodayISO();
  const total = bookings.length;
  const pending = bookings.filter((b) => b.status === 'PENDING').length;
  const approved = bookings.filter((b) => b.status === 'APPROVED').length;
  const rejected = bookings.filter((b) => b.status === 'REJECTED').length;
  const upcoming = bookings.filter(
    (b) => b.date >= today && ['PENDING', 'APPROVED'].includes(b.status)
  );
  const recent = bookings.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user?.profileImage?.url ? (
            <img
              src={user.profileImage.url}
              alt={user.name}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xl">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Track your appointment requests, upcoming sessions, and status updates.
            </p>
          </div>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          Book Appointment
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Bookings" value={total} icon={Calendar} color="indigo" />
        <StatCard title="Pending" value={pending} icon={Clock} color="amber" />
        <StatCard title="Approved" value={approved} icon={CheckCircle2} color="emerald" />
        <StatCard title="Rejected" value={rejected} icon={XCircle} color="rose" />
        <StatCard title="Upcoming" value={upcoming.length} icon={BellRing} color="sky" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Upcoming Appointments</h2>
            <Link
              to="/my-appointments"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No upcoming appointments"
              description="Browse available dates and book your next appointment."
            />
          ) : (
            <div className="space-y-3">
              {upcoming.slice(0, 4).map((b) => (
                <div
                  key={b._id}
                  className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{b.service}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateReadable(b.date)} • {formatTime12h(b.startTime)} –{' '}
                      {formatTime12h(b.endTime)}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1">{b.bookingCode}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Booking Activity */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Booking Activity</h2>
            <Link
              to="/my-appointments"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No booking history yet"
              description="Once you submit a booking request, it will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recent.map((b) => (
                <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{b.service}</p>
                    <p className="text-xs text-slate-500">
                      {b.bookingCode} • {formatDateReadable(b.date)}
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
