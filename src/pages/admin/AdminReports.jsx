import { useEffect, useState, useCallback } from 'react';
import { Download, FileBarChart } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateReadable, formatTime12h } from '../../utils/formatters';

export const AdminReports = () => {
  const toast = useToast();
  const [date, setDate] = useState('');
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState('ALL');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = { status };
      if (date) params.date = date;
      else if (month) params.month = month;

      const { data } = await api.get('/admin/reports', { params });
      setReport(data);
    } catch {
      toast.error('Failed to generate report.');
    } finally {
      setLoading(false);
    }
  }, [date, month, status, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = async () => {
    try {
      const params = { status, format: 'csv' };
      if (date) params.date = date;
      else if (month) params.month = month;

      const res = await api.get('/admin/reports', {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `bookings-report-${date || month || 'all'}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded!');
    } catch {
      toast.error('Failed to export CSV.');
    }
  };

  const summary = report?.summary || {};
  const bookings = report?.bookings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports & Exports</h1>
          <p className="text-sm text-slate-500 mt-1">
            Generate daily or monthly appointment reports and export records to CSV.
          </p>
        </div>
        <button
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Daily Report (Date)
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (e.target.value) setMonth('');
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Monthly Report (Month)
          </label>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              if (e.target.value) setDate('');
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            onClick={() => {
              setDate('');
              setMonth('');
              setStatus('ALL');
            }}
            className="w-full py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {[
          { label: 'Total', val: summary.total || 0 },
          { label: 'Pending', val: summary.pending || 0 },
          { label: 'Approved', val: summary.approved || 0 },
          { label: 'Rejected', val: summary.rejected || 0 },
          { label: 'Cancelled', val: summary.cancelled || 0 },
          { label: 'Completed', val: summary.completed || 0 },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-xl border border-slate-200/80 p-3.5 text-center"
          >
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{item.val}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner text="Generating report..." />
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <FileBarChart className="w-8 h-8 text-slate-300" />
          No booking records match the selected report filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Booking ID</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 px-4 font-mono text-xs font-semibold">
                      {b.bookingCode}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{b.userName}</p>
                      <p className="text-xs text-slate-500">{b.userEmail}</p>
                    </td>
                    <td className="py-3 px-4">{b.service}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {formatDateReadable(b.date)} • {formatTime12h(b.startTime)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
