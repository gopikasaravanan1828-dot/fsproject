import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Eye,
  XCircle,
  RefreshCw,
  Star,
  CalendarCheck,
  Loader2,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { formatDateReadable, formatTime12h, formatDateTime } from '../../utils/formatters';

export const MyAppointments = () => {
  const toast = useToast();
  const { lastEvent } = useSocket();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [detailBooking, setDetailBooking] = useState(null);
  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [availabilities, setAvailabilities] = useState([]);
  const [rescheduleTarget, setRescheduleTarget] = useState({
    availabilityId: '',
    slotId: '',
    reason: '',
  });
  const [feedbackBooking, setFeedbackBooking] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({ rating: 5, comment: '' });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings/my-bookings', {
        params: { status: statusFilter, search },
      });
      setBookings(data.bookings || []);
    } catch {
      toast.error('Failed to load your appointments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    if (lastEvent?.type === 'booking:updated') {
      fetchBookings();
    }
  }, [lastEvent, fetchBookings]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this pending booking?')) return;
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${bookingId}/cancel`);
      toast.success('Booking cancelled.');
      fetchBookings();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not cancel booking.');
    } finally {
      setActionLoading(false);
    }
  };

  const openRescheduleModal = async (booking) => {
    setRescheduleBooking(booking);
    setRescheduleTarget({ availabilityId: '', slotId: '', reason: '' });
    try {
      const { data } = await api.get('/availability');
      setAvailabilities(data.availabilities || []);
    } catch {
      toast.error('Failed to load available slots for rescheduling.');
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget.availabilityId || !rescheduleTarget.slotId) {
      toast.error('Please select a new time slot.');
      return;
    }
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${rescheduleBooking._id}/reschedule`, rescheduleTarget);
      toast.success('Reschedule request sent to admin!');
      setRescheduleBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to submit reschedule request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/feedback', {
        bookingId: feedbackBooking._id,
        rating: feedbackForm.rating,
        comment: feedbackForm.comment,
      });
      toast.success('Thank you for your feedback!');
      setFeedbackBooking(null);
      setFeedbackForm({ rating: 5, comment: '' });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not submit feedback.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Appointments</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track status, view admin remarks, cancel pending requests, or request rescheduling.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Booking ID or service..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading your appointments..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No appointments found"
          description="Try adjusting your filters or book a new appointment."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-4">Booking ID</th>
                  <th className="py-3.5 px-4">Service</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Admin Remarks</th>
                  <th className="py-3.5 px-4">Created</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700">
                      {b.bookingCode}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">{b.service}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{formatDateReadable(b.date)}</div>
                      <div className="text-xs text-slate-400">
                        {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={b.status} />
                      {b.rescheduleRequest?.status === 'PENDING' && (
                        <span className="block text-[11px] text-amber-600 font-medium mt-1">
                          Reschedule Pending
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                      {b.status === 'REJECTED'
                        ? b.rejectionReason
                        : b.adminRemarks || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDateTime(b.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setDetailBooking(b)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {b.status === 'PENDING' && (
                          <button
                            onClick={() => handleCancel(b._id)}
                            disabled={actionLoading}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            title="Cancel Pending Booking"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                        {['PENDING', 'APPROVED'].includes(b.status) &&
                          b.rescheduleRequest?.status !== 'PENDING' && (
                            <button
                              onClick={() => openRescheduleModal(b)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                              title="Request Reschedule"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                        {b.status === 'COMPLETED' && (
                          <button
                            onClick={() => setFeedbackBooking(b)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50"
                            title="Leave Feedback"
                          >
                            <Star className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title={`Booking ${detailBooking?.bookingCode || ''}`}
      >
        {detailBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={detailBooking.status} />
            </div>
            <div>
              <p className="text-slate-500 text-xs">Service</p>
              <p className="font-semibold text-slate-900">{detailBooking.service}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-slate-500 text-xs">Date</p>
                <p className="font-medium">{formatDateReadable(detailBooking.date)}</p>
              </div>
              <div>
                <p className="text-slate-500 text-xs">Time</p>
                <p className="font-medium">
                  {formatTime12h(detailBooking.startTime)} –{' '}
                  {formatTime12h(detailBooking.endTime)}
                </p>
              </div>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Reason</p>
              <p className="text-slate-800 mt-0.5">{detailBooking.reason}</p>
            </div>
            {detailBooking.notes && (
              <div>
                <p className="text-slate-500 text-xs">Additional Notes</p>
                <p className="text-slate-800 mt-0.5">{detailBooking.notes}</p>
              </div>
            )}
            {detailBooking.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                <p className="text-xs font-bold uppercase">Rejection Reason</p>
                <p className="mt-1">{detailBooking.rejectionReason}</p>
              </div>
            )}
            {detailBooking.adminRemarks && (
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900">
                <p className="text-xs font-bold uppercase">Admin Comments</p>
                <p className="mt-1">{detailBooking.adminRemarks}</p>
              </div>
            )}
            {detailBooking.rescheduleRequest?.status !== 'NONE' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                <p className="text-xs font-bold uppercase">
                  Reschedule Request ({detailBooking.rescheduleRequest.status})
                </p>
                <p className="mt-1 text-xs">
                  Requested: {formatDateReadable(detailBooking.rescheduleRequest.requestedDate)}{' '}
                  at {formatTime12h(detailBooking.rescheduleRequest.requestedStartTime)}
                </p>
                {detailBooking.rescheduleRequest.adminComment && (
                  <p className="mt-1 text-xs">
                    Admin Note: {detailBooking.rescheduleRequest.adminComment}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleBooking)}
        onClose={() => setRescheduleBooking(null)}
        title="Request Reschedule"
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Choose New Available Slot
            </label>
            <div className="max-h-56 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3">
              {availabilities.length === 0 ? (
                <p className="text-xs text-slate-500">No open slots available.</p>
              ) : (
                availabilities.map((avail) => {
                  const openSlots = avail.generatedSlots.filter(
                    (s) => s.bookedCount < avail.maxBookingsPerSlot
                  );
                  if (openSlots.length === 0) return null;
                  return (
                    <div key={avail._id} className="space-y-1.5">
                      <p className="text-xs font-bold text-slate-700">
                        {formatDateReadable(avail.date)} — {avail.title}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {openSlots.map((slot) => {
                          const active = rescheduleTarget.slotId === slot._id;
                          return (
                            <button
                              key={slot._id}
                              type="button"
                              onClick={() =>
                                setRescheduleTarget((prev) => ({
                                  ...prev,
                                  availabilityId: avail._id,
                                  slotId: slot._id,
                                }))
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                                active
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400'
                              }`}
                            >
                              {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Reason for Rescheduling
            </label>
            <textarea
              required
              rows={3}
              value={rescheduleTarget.reason}
              onChange={(e) =>
                setRescheduleTarget((prev) => ({ ...prev, reason: e.target.value }))
              }
              placeholder="Explain why you need to move this appointment..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={actionLoading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            Submit Reschedule Request
          </button>
        </form>
      </Modal>

      {/* Feedback Modal */}
      <Modal
        isOpen={Boolean(feedbackBooking)}
        onClose={() => setFeedbackBooking(null)}
        title="Rate Your Appointment"
      >
        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setFeedbackForm((prev) => ({ ...prev, rating: num }))}
                  className={`p-2 rounded-xl border ${
                    feedbackForm.rating >= num
                      ? 'bg-amber-50 border-amber-300 text-amber-500'
                      : 'bg-white border-slate-200 text-slate-300'
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Review & Feedback
            </label>
            <textarea
              required
              rows={3}
              value={feedbackForm.comment}
              onChange={(e) =>
                setFeedbackForm((prev) => ({ ...prev, comment: e.target.value }))
              }
              placeholder="Share your experience..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={actionLoading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            Submit Feedback
          </button>
        </form>
      </Modal>
    </div>
  );
};
