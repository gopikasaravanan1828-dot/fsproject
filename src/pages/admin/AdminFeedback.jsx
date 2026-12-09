import { useEffect, useState } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { EmptyState } from '../../components/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export const AdminFeedback = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/feedback')
      .then((res) => setFeedbacks(res.data.feedbacks || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading client feedback..." />;

  const avgRating =
    feedbacks.length > 0
      ? (feedbacks.reduce((acc, f) => acc + f.rating, 0) / feedbacks.length).toFixed(1)
      : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Client Feedback & Ratings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Reviews submitted by clients after completed appointments.
          </p>
        </div>
        <div className="bg-white px-5 py-3 rounded-2xl border border-slate-200 flex items-center gap-3">
          <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
          <div>
            <p className="text-xs text-slate-500">Average Rating</p>
            <p className="text-lg font-bold text-slate-900">
              {avgRating} <span className="text-xs font-normal text-slate-400">({feedbacks.length})</span>
            </p>
          </div>
        </div>
      </div>

      {feedbacks.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No feedback submitted yet"
          description="Client reviews for completed appointments will appear here."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {feedbacks.map((f) => (
            <div
              key={f._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{f.userId?.name || 'Client'}</p>
                  <p className="text-xs text-slate-500">
                    {f.bookingId?.service} ({f.bookingId?.bookingCode})
                  </p>
                </div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < f.rating ? 'fill-current' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{f.comment}</p>
              <p className="text-xs text-slate-400">{formatDateTime(f.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
