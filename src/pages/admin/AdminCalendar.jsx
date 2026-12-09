import { useEffect, useState, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateReadable, formatTime12h, getTodayISO } from '../../utils/formatters';

const STATUS_DOT = {
  PENDING: 'bg-amber-500 text-amber-900 bg-amber-50 border-amber-200',
  APPROVED: 'bg-emerald-500 text-emerald-900 bg-emerald-50 border-emerald-200',
  REJECTED: 'bg-rose-500 text-rose-900 bg-rose-50 border-rose-200',
  CANCELLED: 'bg-slate-400 text-slate-700 bg-slate-100 border-slate-200',
  COMPLETED: 'bg-indigo-500 text-indigo-900 bg-indigo-50 border-indigo-200',
};

export const AdminCalendar = () => {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('month'); // month | week | day
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings');
      setBookings(data.bookings || []);
    } catch {
      toast.error('Failed to load calendar appointments.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const toISO = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const bookingsByDate = useMemo(() => {
    const map = {};
    for (const b of bookings) {
      if (!map[b.date]) map[b.date] = [];
      map[b.date].push(b);
    }
    return map;
  }, [bookings]);

  const navigatePeriod = (dir) => {
    const next = new Date(cursorDate);
    if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCursorDate(next);
  };

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const start = new Date(year, month, 1 - startOffset);
    const days = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    return days;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(cursorDate.getDate() - cursorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursorDate]);

  if (loading) return <LoadingSpinner text="Loading appointment calendar..." />;

  const todayISO = getTodayISO();
  const cursorISO = toISO(cursorDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appointment Calendar</h1>
          <p className="text-sm text-slate-500 mt-1">
            Color-coded schedule across daily, weekly, and monthly views.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['month', 'week', 'day'].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize ${
                view === v
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Controls & Legend */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigatePeriod(-1)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCursorDate(new Date())}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
          >
            Today
          </button>
          <button
            onClick={() => navigatePeriod(1)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <h2 className="text-base font-bold text-slate-900 ml-2">
            {view === 'month' &&
              cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            {view === 'week' &&
              `Week of ${formatDateReadable(toISO(weekDays[0]))}`}
            {view === 'day' && formatDateReadable(cursorISO)}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Approved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Rejected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Cancelled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Completed
          </span>
        </div>
      </div>

      {/* Month View */}
      {view === 'month' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500 text-center py-2.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {monthDays.map((d, idx) => {
              const iso = toISO(d);
              const inMonth = d.getMonth() === cursorDate.getMonth();
              const isToday = iso === todayISO;
              const items = bookingsByDate[iso] || [];
              return (
                <div
                  key={idx}
                  className={`min-h-28 p-2 ${inMonth ? 'bg-white' : 'bg-slate-50/70'}`}
                >
                  <div
                    className={`text-xs font-bold mb-1.5 w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday
                        ? 'bg-indigo-600 text-white'
                        : inMonth
                        ? 'text-slate-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {d.getDate()}
                  </div>
                  <div className="space-y-1">
                    {items.slice(0, 3).map((b) => (
                      <button
                        key={b._id}
                        onClick={() => setSelectedBooking(b)}
                        className={`w-full text-left px-1.5 py-1 rounded-md border text-[11px] font-semibold truncate ${
                          STATUS_DOT[b.status] || 'bg-slate-100'
                        }`}
                      >
                        {formatTime12h(b.startTime)} {b.userName}
                      </button>
                    ))}
                    {items.length > 3 && (
                      <button
                        onClick={() => {
                          setCursorDate(d);
                          setView('day');
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:underline pl-1"
                      >
                        +{items.length - 3} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === 'week' && (
        <div className="grid md:grid-cols-7 gap-3">
          {weekDays.map((d) => {
            const iso = toISO(d);
            const items = bookingsByDate[iso] || [];
            return (
              <div
                key={iso}
                className="bg-white rounded-2xl border border-slate-200/80 p-3 min-h-64 space-y-2"
              >
                <div className="pb-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-500">
                    {d.toLocaleDateString('en-US', { weekday: 'short' })}
                  </p>
                  <p className="text-sm font-bold text-slate-900">{d.getDate()}</p>
                </div>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-400 pt-2">No bookings</p>
                ) : (
                  items.map((b) => (
                    <button
                      key={b._id}
                      onClick={() => setSelectedBooking(b)}
                      className={`w-full text-left p-2 rounded-xl border text-xs space-y-0.5 ${
                        STATUS_DOT[b.status]
                      }`}
                    >
                      <p className="font-bold truncate">{b.userName}</p>
                      <p className="text-[11px]">{formatTime12h(b.startTime)}</p>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Day View */}
      {view === 'day' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3">
          {(bookingsByDate[cursorISO] || []).length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
              <CalendarIcon className="w-8 h-8 text-slate-300" />
              No appointments scheduled for {formatDateReadable(cursorISO)}.
            </div>
          ) : (
            (bookingsByDate[cursorISO] || []).map((b) => (
              <div
                key={b._id}
                onClick={() => setSelectedBooking(b)}
                className="p-4 rounded-xl border border-slate-200 hover:border-indigo-300 cursor-pointer flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)} • {b.service}
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    {b.userName} ({b.userEmail})
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))
          )}
        </div>
      )}

      {/* Appointment Detail Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Appointment ${selectedBooking?.bookingCode || ''}`}
      >
        {selectedBooking && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={selectedBooking.status} />
            </div>
            <p>
              <strong>Client:</strong> {selectedBooking.userName} ({selectedBooking.userEmail})
            </p>
            <p>
              <strong>Phone:</strong> {selectedBooking.userPhone}
            </p>
            <p>
              <strong>Service:</strong> {selectedBooking.service}
            </p>
            <p>
              <strong>Schedule:</strong> {formatDateReadable(selectedBooking.date)} at{' '}
              {formatTime12h(selectedBooking.startTime)} –{' '}
              {formatTime12h(selectedBooking.endTime)}
            </p>
            <p>
              <strong>Reason:</strong> {selectedBooking.reason}
            </p>
            {selectedBooking.adminRemarks && (
              <p>
                <strong>Admin Remarks:</strong> {selectedBooking.adminRemarks}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
