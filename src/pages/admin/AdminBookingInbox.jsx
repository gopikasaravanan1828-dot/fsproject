import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Inbox,
  CheckCheck,
  RefreshCw,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { formatDateReadable, formatTime12h, formatDateTime } from '../../utils/formatters';

export const AdminBookingInbox = ({ defaultFilter = 'all', pageTitle = 'Booking Request Inbox' }) => {
  const toast = useToast();
  const { lastEvent } = useSocket();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState(defaultFilter);
  const [search, setSearch] = useState('');

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rescheduleComment, setRescheduleComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchBookings = useCallback(async () => {
    try {
      const params = { search };
      if (['today', 'upcoming'].includes(filterMode)) {
        params.filter = filterMode;
      } else if (filterMode !== 'all') {
        params.status = filterMode.toUpperCase();
      }

      const { data } = await api.get('/bookings', { params });
      setBookings(data.bookings || []);
    } catch {
      toast.error('Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [filterMode, search, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    if (
      lastEvent?.type === 'booking:created' ||
      lastEvent?.type === 'booking:updated'
    ) {
      fetchBookings();
    }
  }, [lastEvent, fetchBookings]);

  const openDetail = (booking) => {
    setSelectedBooking(booking);
    setAdminRemarks(booking.adminRemarks || '');
    setRejectMode(false);
    setRejectionReason('');
    setRescheduleComment('');
  };

  const handleApprove = async (bookingId) => {
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${bookingId}/approve`, { adminRemarks });
      toast.success('Booking approved and user notified!');
      setSelectedBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not approve booking.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${selectedBooking._id}/reject`, {
        rejectionReason,
        adminRemarks,
      });
      toast.success('Booking rejected and slot released.');
      setSelectedBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not reject booking.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (bookingId) => {
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${bookingId}/complete`);
      toast.success('Booking marked as completed.');
      setSelectedBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRescheduleDecision = async (action) => {
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${selectedBooking._id}/reschedule`, {
        action,
        adminComment: rescheduleComment,
      });
      toast.success(
        action === 'approve' ? 'Reschedule approved!' : 'Reschedule request declined.'
      );
      setSelectedBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to process reschedule.');
    } finally {
      setActionLoading(false);
    }
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'REJECTED', label: 'Rejected' },
    { key: 'CANCELLED', label: 'Cancelled' },
    { key: 'COMPLETED', label: 'Completed' },
    { key: 'today', label: "Today's" },
    { key: 'upcoming', label: 'Upcoming' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{pageTitle}</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review incoming appointment requests, approve or reject slots, and manage reschedules.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Booking ID, name, email, or date..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilterMode(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterMode === f.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading booking requests..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No matching bookings"
          description="There are no booking requests matching the current filter."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-4">Booking ID</th>
                  <th className="py-3.5 px-4">Client</th>
                  <th className="py-3.5 px-4">Service</th>
                  <th className="py-3.5 px-4">Requested Date & Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700">
                      {b.bookingCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{b.userName}</p>
                      <p className="text-xs text-slate-500">{b.userEmail}</p>
                      <p className="text-xs text-slate-400">{b.userPhone}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{b.service}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{formatDateReadable(b.date)}</div>
                      <div className="text-xs text-slate-400">
                        {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={b.status} />
                      {b.rescheduleRequest?.status === 'PENDING' && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                          <RefreshCw className="w-3 h-3" /> Reschedule Requested
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDateTime(b.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openDetail(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review / Approve / Reject Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Booking Request ${selectedBooking?.bookingCode || ''}`}
        maxWidth="max-w-xl"
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedBooking.status} />
              <span className="text-xs text-slate-400">
                Submitted {formatDateTime(selectedBooking.createdAt)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Client Name</p>
                <p className="font-semibold text-slate-900">{selectedBooking.userName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="font-medium text-slate-800">{selectedBooking.userPhone}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-medium text-slate-800">{selectedBooking.userEmail}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Requested Service</p>
                <p className="font-semibold text-slate-900">{selectedBooking.service}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Date & Time</p>
                <p className="font-semibold text-indigo-700">
                  {formatDateReadable(selectedBooking.date)} •{' '}
                  {formatTime12h(selectedBooking.startTime)} –{' '}
                  {formatTime12h(selectedBooking.endTime)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Reason for Appointment
              </p>
              <p className="mt-1 text-slate-800">{selectedBooking.reason}</p>
            </div>

            {selectedBooking.notes && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Additional Notes
                </p>
                <p className="mt-1 text-slate-700">{selectedBooking.notes}</p>
              </div>
            )}

            {/* Pending Reschedule Request */}
            {selectedBooking.rescheduleRequest?.status === 'PENDING' && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                <p className="text-xs font-bold uppercase text-amber-800">
                  Pending Reschedule Request
                </p>
                <p className="text-xs text-amber-900">
                  Requested New Slot:{' '}
                  <strong>
                    {formatDateReadable(selectedBooking.rescheduleRequest.requestedDate)} at{' '}
                    {formatTime12h(selectedBooking.rescheduleRequest.requestedStartTime)} –{' '}
                    {formatTime12h(selectedBooking.rescheduleRequest.requestedEndTime)}
                  </strong>
                </p>
                <p className="text-xs text-amber-900">
                  Reason: {selectedBooking.rescheduleRequest.reason}
                </p>
                <input
                  type="text"
                  value={rescheduleComment}
                  onChange={(e) => setRescheduleComment(e.target.value)}
                  placeholder="Optional comment for reschedule decision..."
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-xs"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRescheduleDecision('approve')}
                    disabled={actionLoading}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Approve Reschedule
                  </button>
                  <button
                    onClick={() => handleRescheduleDecision('reject')}
                    disabled={actionLoading}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    Decline Reschedule
                  </button>
                </div>
              </div>
            )}

            {/* Approve / Reject Controls for PENDING */}
            {selectedBooking.status === 'PENDING' && !rejectMode && (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Admin Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={adminRemarks}
                    onChange={(e) => setAdminRemarks(e.target.value)}
                    placeholder="Add instructions or remarks for the client..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleApprove(selectedBooking._id)}
                    disabled={actionLoading}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    APPROVE
                  </button>
                  <button
                    onClick={() => setRejectMode(true)}
                    disabled={actionLoading}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    REJECT
                  </button>
                </div>
              </div>
            )}

            {/* Rejection Reason Form */}
            {selectedBooking.status === 'PENDING' && rejectMode && (
              <form
                onSubmit={handleReject}
                className="pt-3 border-t border-slate-200 space-y-3"
              >
                <div>
                  <label className="block text-xs font-semibold text-rose-700 mb-1">
                    Rejection Reason (Required)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this appointment cannot be accommodated..."
                    className="w-full px-3.5 py-2 rounded-xl border border-rose-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setRejectMode(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50"
                  >
                    Confirm Rejection & Release Slot
                  </button>
                </div>
              </form>
            )}

            {/* Mark Completed for APPROVED */}
            {selectedBooking.status === 'APPROVED' && (
              <div className="pt-3 border-t border-slate-200">
                <button
                  onClick={() => handleComplete(selectedBooking._id)}
                  disabled={actionLoading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  <CheckCheck className="w-4 h-4" />
                  Mark Appointment as Completed
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
