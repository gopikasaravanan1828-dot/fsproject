import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  Clock,
  Trash2,
  Edit3,
  Power,
  Calendar,
  Loader2,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { formatDateReadable, formatTime12h, getTodayISO } from '../../utils/formatters';

const previewSlots = (startTime, endTime, slotDuration, breakDuration) => {
  if (!startTime || !endTime || !slotDuration || slotDuration < 5) return [];
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  if (startMin >= endMin) return [];

  const slots = [];
  let cursor = startMin;
  while (cursor + Number(slotDuration) <= endMin && slots.length < 50) {
    const end = cursor + Number(slotDuration);
    const fmt = (m) =>
      `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    slots.push({ startTime: fmt(cursor), endTime: fmt(end) });
    cursor = end + Number(breakDuration || 0);
  }
  return slots;
};

export const AdminAvailability = () => {
  const toast = useToast();
  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [dateInput, setDateInput] = useState(getTodayISO());
  const [selectedDates, setSelectedDates] = useState([getTodayISO()]);
  const [form, setForm] = useState({
    startTime: '09:00',
    endTime: '12:00',
    slotDuration: 30,
    breakDuration: 0,
    maxBookingsPerSlot: 1,
    title: 'General Consultation',
    description: '',
    isActive: true,
  });

  const [editAvail, setEditAvail] = useState(null);

  const fetchAvailabilities = useCallback(async () => {
    try {
      const { data } = await api.get('/availability', {
        params: { includeInactive: 'true' },
      });
      setAvailabilities(data.availabilities || []);
    } catch {
      toast.error('Failed to load availability records.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAvailabilities();
  }, [fetchAvailabilities]);

  const generatedPreview = useMemo(
    () =>
      previewSlots(
        form.startTime,
        form.endTime,
        form.slotDuration,
        form.breakDuration
      ),
    [form.startTime, form.endTime, form.slotDuration, form.breakDuration]
  );

  const addDate = () => {
    if (!dateInput) return;
    if (!selectedDates.includes(dateInput)) {
      setSelectedDates((prev) => [...prev, dateInput].sort());
    }
  };

  const removeDate = (d) => {
    setSelectedDates((prev) => prev.filter((item) => item !== d));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const datesToUse = selectedDates.length > 0 ? selectedDates : [dateInput];
    if (datesToUse.length === 0) {
      toast.error('Please select at least one date.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/availability', {
        dates: datesToUse,
        ...form,
      });
      toast.success(`Availability created for ${datesToUse.length} date(s)!`);
      fetchAvailabilities();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to create availability.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (avail) => {
    try {
      await api.put(`/availability/${avail._id}`, { isActive: !avail.isActive });
      toast.success(`Availability ${avail.isActive ? 'disabled' : 'enabled'}.`);
      fetchAvailabilities();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this availability schedule?')) return;
    try {
      await api.delete(`/availability/${id}`);
      toast.success('Availability deleted.');
      fetchAvailabilities();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete availability.');
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/availability/${editAvail._id}`, {
        title: editAvail.title,
        description: editAvail.description,
        date: editAvail.date,
        startTime: editAvail.startTime,
        endTime: editAvail.endTime,
        slotDuration: editAvail.slotDuration,
        breakDuration: editAvail.breakDuration,
        maxBookingsPerSlot: editAvail.maxBookingsPerSlot,
        isActive: editAvail.isActive,
      });
      toast.success('Availability updated!');
      setEditAvail(null);
      fetchAvailabilities();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update availability.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manage Availability</h1>
        <p className="text-sm text-slate-500 mt-1">
          Publish available dates, configure slot durations & breaks, and automatically generate time slots.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Create Availability Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4 h-fit"
        >
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-600" />
            Add Availability
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Select Date(s)
            </label>
            <div className="flex gap-2">
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={addDate}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                + Add Date
              </button>
            </div>
            {selectedDates.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {selectedDates.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold"
                  >
                    {d}
                    <button
                      type="button"
                      onClick={() => removeDate(d)}
                      className="text-indigo-400 hover:text-indigo-700"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Start Time
              </label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                End Time
              </label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                required
                value={form.slotDuration}
                onChange={(e) => setForm({ ...form, slotDuration: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Break (min)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={form.breakDuration}
                onChange={(e) => setForm({ ...form, breakDuration: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Max / Slot
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={form.maxBookingsPerSlot}
                onChange={(e) =>
                  setForm({ ...form, maxBookingsPerSlot: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Title / Service Category
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Details shown to clients..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {/* Slot Preview */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-bold text-slate-700 mb-2">
              Generated Slots Preview ({generatedPreview.length})
            </p>
            {generatedPreview.length === 0 ? (
              <p className="text-xs text-rose-600">
                Invalid time range or duration. Adjust start/end time.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {generatedPreview.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                  >
                    {formatTime12h(s.startTime)} – {formatTime12h(s.endTime)}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || generatedPreview.length === 0}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Publish Availability
          </button>
        </form>

        {/* Existing Availability List */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <LoadingSpinner text="Loading schedules..." />
          ) : availabilities.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No availability published"
              description="Use the form on the left to publish your first appointment window."
            />
          ) : (
            availabilities.map((avail) => (
              <div
                key={avail._id}
                className={`bg-white rounded-2xl border p-5 shadow-xs space-y-3 ${
                  avail.isActive ? 'border-slate-200/80' : 'border-slate-200 opacity-65'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                        {formatDateReadable(avail.date)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          avail.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {avail.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1.5">
                      {avail.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {formatTime12h(avail.startTime)} – {formatTime12h(avail.endTime)} •{' '}
                      {avail.slotDuration}m slots
                      {avail.breakDuration > 0 ? ` • ${avail.breakDuration}m break` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleActive(avail)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      title={avail.isActive ? 'Disable' : 'Enable'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditAvail({ ...avail })}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(avail._id)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  {avail.generatedSlots.map((slot) => {
                    const isFull = slot.bookedCount >= avail.maxBookingsPerSlot;
                    return (
                      <div
                        key={slot._id}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between ${
                          isFull
                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                            : 'bg-emerald-50/50 border-emerald-200 text-emerald-800'
                        }`}
                      >
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTime12h(slot.startTime)}
                        </span>
                        <span className="text-[10px] font-bold">
                          {slot.bookedCount}/{avail.maxBookingsPerSlot}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editAvail)}
        onClose={() => setEditAvail(null)}
        title="Edit Availability"
      >
        {editAvail && (
          <form onSubmit={handleEditSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                required
                value={editAvail.title}
                onChange={(e) => setEditAvail({ ...editAvail, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={editAvail.description}
                onChange={(e) =>
                  setEditAvail({ ...editAvail, description: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={editAvail.date}
                  onChange={(e) => setEditAvail({ ...editAvail, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Max / Slot
                </label>
                <input
                  type="number"
                  min={1}
                  value={editAvail.maxBookingsPerSlot}
                  onChange={(e) =>
                    setEditAvail({
                      ...editAvail,
                      maxBookingsPerSlot: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              Save Changes
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};
