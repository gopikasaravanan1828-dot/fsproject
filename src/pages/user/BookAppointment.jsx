import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, CheckCircle2, Loader2, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EmptyState } from '../../components/EmptyState';
import { formatDateReadable, formatTime12h } from '../../utils/formatters';

export const BookAppointment = () => {
  const { user } = useAuth();
  const toast = useToast();
  const { lastEvent } = useSocket();

  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedAvailability, setSelectedAvailability] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [form, setForm] = useState({
    service: '',
    userName: user?.name || '',
    userEmail: user?.email || '',
    userPhone: user?.phone || '',
    reason: '',
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const fetchAvailability = useCallback(async () => {
    try {
      const { data } = await api.get('/availability');
      const list = data.availabilities || [];
      setAvailabilities(list);
      if (list.length > 0 && !selectedDate) {
        setSelectedDate(list[0].date);
      }
    } catch {
      toast.error('Failed to load available dates.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, toast]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  useEffect(() => {
    if (lastEvent?.type === 'availability:updated') {
      fetchAvailability();
    }
  }, [lastEvent, fetchAvailability]);

  const uniqueDates = [...new Set(availabilities.map((a) => a.date))];
  const dayAvailabilities = availabilities.filter((a) => a.date === selectedDate);

  const handleSelectSlot = (avail, slot) => {
    setSelectedAvailability(avail);
    setSelectedSlot(slot);
    setForm((prev) => ({
      ...prev,
      service: prev.service || avail.title || 'General Consultation',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAvailability || !selectedSlot) {
      toast.error('Please select an available time slot first.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        availabilityId: selectedAvailability._id,
        slotId: selectedSlot._id,
        service: form.service,
        userName: form.userName,
        userEmail: form.userEmail,
        userPhone: form.userPhone,
        reason: form.reason,
        notes: form.notes,
      });

      setConfirmedBooking(data.booking);
      setSelectedSlot(null);
      setSelectedAvailability(null);
      setForm((prev) => ({ ...prev, reason: '', notes: '' }));
      toast.success('Appointment request submitted!');
      fetchAvailability();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to submit booking.');
      fetchAvailability();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading available appointment slots..." />;

  if (confirmedBooking) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Booking Request Submitted!</h2>
        <p className="text-sm text-slate-600 mt-2">
          Your request is currently <strong className="text-amber-600">PENDING</strong> admin
          review. You will be notified as soon as it is approved.
        </p>

        <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2 text-sm">
          <p>
            <span className="text-slate-500">Booking ID:</span>{' '}
            <strong className="font-mono">{confirmedBooking.bookingCode}</strong>
          </p>
          <p>
            <span className="text-slate-500">Service:</span>{' '}
            <strong>{confirmedBooking.service}</strong>
          </p>
          <p>
            <span className="text-slate-500">Date:</span>{' '}
            <strong>{formatDateReadable(confirmedBooking.date)}</strong>
          </p>
          <p>
            <span className="text-slate-500">Time:</span>{' '}
            <strong>
              {formatTime12h(confirmedBooking.startTime)} –{' '}
              {formatTime12h(confirmedBooking.endTime)}
            </strong>
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/my-appointments"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            View My Appointments
          </Link>
          <button
            onClick={() => setConfirmedBooking(null)}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Book Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Book an Appointment</h1>
        <p className="text-sm text-slate-500 mt-1">
          Select an available date and open time slot to submit your appointment request.
        </p>
      </div>

      {availabilities.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No available slots right now"
          description="Administrators have not published any upcoming availability windows yet. Please check back soon."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Date & Slot Selection */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
                1. Select Available Date
              </h2>
              <div className="flex flex-wrap gap-2">
                {uniqueDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setSelectedDate(d);
                      setSelectedSlot(null);
                      setSelectedAvailability(null);
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                      selectedDate === d
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {formatDateReadable(d)}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-5">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                2. Select Available Time Slot
              </h2>

              {dayAvailabilities.map((avail) => {
                const openSlots = avail.generatedSlots.filter(
                  (s) => s.bookedCount < avail.maxBookingsPerSlot
                );

                return (
                  <div
                    key={avail._id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{avail.title}</h3>
                        {avail.description && (
                          <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5 text-indigo-500" />
                            {avail.description}
                          </p>
                        )}
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                        {avail.slotDuration} min duration
                      </span>
                    </div>

                    {openSlots.length === 0 ? (
                      <p className="text-xs text-rose-600 font-medium">
                        All slots in this window are currently booked or pending approval.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {openSlots.map((slot) => {
                          const isSelected = selectedSlot?._id === slot._id;
                          return (
                            <button
                              key={slot._id}
                              type="button"
                              onClick={() => handleSelectSlot(avail, slot)}
                              className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                                isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:text-indigo-600'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Booking Form */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4 sticky top-24"
            >
              <h2 className="text-lg font-bold text-slate-900">3. Appointment Details</h2>

              {selectedSlot ? (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                  <p className="font-semibold">Selected Slot:</p>
                  <p className="mt-0.5">
                    {formatDateReadable(selectedAvailability.date)} •{' '}
                    {formatTime12h(selectedSlot.startTime)} –{' '}
                    {formatTime12h(selectedSlot.endTime)}
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Please choose an open time slot on the left to continue.
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Service / Appointment Title
                </label>
                <input
                  type="text"
                  required
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                  placeholder="e.g., Initial Consultation"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.userName}
                    onChange={(e) => setForm({ ...form, userName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={form.userPhone}
                    onChange={(e) => setForm({ ...form, userPhone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.userEmail}
                  onChange={(e) => setForm({ ...form, userEmail: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Reason for Appointment
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Briefly describe the purpose of your appointment..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any special requests or context..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedSlot}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Submit Booking Request'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
