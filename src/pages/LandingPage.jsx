import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Bell,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Users,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatDateReadable, formatTime12h } from '../utils/formatters';

export const LandingPage = () => {
  const { user } = useAuth();
  const [upcomingSlots, setUpcomingSlots] = useState([]);

  useEffect(() => {
    api
      .get('/availability')
      .then((res) => {
        setUpcomingSlots((res.data.availabilities || []).slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold shadow-sm">
              A
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              AppointFlow
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-indigo-600 transition-colors">
              Features
            </a>
            <a href="#services" className="hover:text-indigo-600 transition-colors">
              Availability
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-xs"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/admin/login"
                  className="hidden sm:inline-flex px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Admin Portal
                </Link>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-indigo-600"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 text-indigo-700 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Real-Time Appointment Scheduling & Management
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-tight">
            Book, Manage & Approve Appointments{' '}
            <span className="text-indigo-600">Without the Back-and-Forth</span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Browse live time slots, submit appointment requests in seconds, and receive instant
            approvals, rescheduling updates, and reminders—all in one unified platform.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={user ? '/book' : '/register'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200"
            >
              Book an Appointment
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white text-slate-700 font-semibold border border-slate-300 hover:bg-slate-50 transition-all"
            >
              Client Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-bold text-slate-900">How It Works</h2>
            <p className="mt-3 text-slate-600">
              Three simple steps from checking live availability to your confirmed session.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Browse Live Availability',
                desc: 'Select a date and view only genuinely open time slots—automatically updated to prevent double-bookings.',
                icon: Clock,
              },
              {
                step: '02',
                title: 'Submit Your Request',
                desc: 'Choose your service, add your reason for the visit, and submit your request straight to the admin inbox.',
                icon: CalendarCheck,
              },
              {
                step: '03',
                title: 'Get Instant Updates',
                desc: 'Receive real-time dashboard notifications and email confirmations when your appointment is approved.',
                icon: Bell,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-xs"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-300">{item.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-bold text-slate-900">Built for Modern Teams & Clients</h2>
            <p className="mt-3 text-slate-600">
              Role-based portals, conflict-free scheduling, and real-time synchronization.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Conflict-Free Slot Locking',
                desc: 'Pending and approved requests lock slots atomically so two users can never book the same time.',
                icon: ShieldCheck,
              },
              {
                title: 'Real-Time Notifications',
                desc: 'Instant Socket.IO updates plus email alerts for confirmations, approvals, rejections, and reminders.',
                icon: Bell,
              },
              {
                title: 'Flexible Rescheduling',
                desc: 'Clients can request a new date or time, and admins can approve or decline with one click.',
                icon: Clock,
              },
              {
                title: 'Admin Analytics & Calendar',
                desc: 'Interactive daily/monthly charts, status breakdowns, and daily/weekly/monthly calendar views.',
                icon: BarChart3,
              },
              {
                title: 'Client & Account Management',
                desc: 'Admins can search clients, inspect booking histories, and activate or deactivate accounts.',
                icon: Users,
              },
              {
                title: 'CSV Reports & Feedback',
                desc: 'Export filtered booking records to CSV and collect post-appointment ratings and reviews.',
                icon: CheckCircle2,
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-6 rounded-2xl border border-slate-200/80 hover:border-indigo-200 hover:shadow-sm transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Available Services / Upcoming Windows */}
      <section id="services" className="py-20 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900">Upcoming Available Sessions</h2>
              <p className="mt-2 text-slate-600">
                Live windows published by our administrators.
              </p>
            </div>
            <Link
              to={user ? '/book' : '/register'}
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All Slots <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {upcomingSlots.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-6">
              {upcomingSlots.map((avail) => {
                const openCount = avail.generatedSlots.filter(
                  (s) => s.bookedCount < avail.maxBookingsPerSlot
                ).length;
                return (
                  <div
                    key={avail._id}
                    className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3">
                        {formatDateReadable(avail.date)}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">{avail.title}</h3>
                      <p className="text-sm text-slate-500 mt-1">
                        {avail.description || `${avail.slotDuration}-minute appointment slots`}
                      </p>
                      <p className="text-sm font-medium text-slate-700 mt-4">
                        {formatTime12h(avail.startTime)} – {formatTime12h(avail.endTime)}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-600">
                        {openCount} slot{openCount !== 1 ? 's' : ''} open
                      </span>
                      <Link
                        to={user ? '/book' : '/login'}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        Book Now →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center">
              <p className="text-slate-600 text-sm">
                Sign in or create an account to browse live appointment dates and reserve your slot.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Create Free Account
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-indigo-600 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold">Ready to Schedule Your Next Appointment?</h2>
          <p className="mt-3 text-indigo-100">
            Create your client account in under a minute and book your preferred time slot.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="px-6 py-3 rounded-xl bg-white text-indigo-600 font-semibold hover:bg-indigo-50 transition-colors"
            >
              Register Now
            </Link>
            <Link
              to="/admin/login"
              className="px-6 py-3 rounded-xl border border-indigo-400 text-white font-semibold hover:bg-indigo-700 transition-colors"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
              A
            </div>
            <span className="font-semibold text-white">AppointFlow</span>
          </div>
          <p>© {new Date().getFullYear()} AppointFlow Appointment Management System.</p>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-white">
              Client Login
            </Link>
            <Link to="/admin/login" className="hover:text-white">
              Admin Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
