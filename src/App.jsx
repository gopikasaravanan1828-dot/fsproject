import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminLoginPage } from './pages/AdminLoginPage';

import { UserDashboard } from './pages/user/UserDashboard';
import { BookAppointment } from './pages/user/BookAppointment';
import { MyAppointments } from './pages/user/MyAppointments';
import { NotificationsPage } from './pages/user/NotificationsPage';
import { ProfileSettingsPage } from './pages/user/ProfileSettingsPage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminBookingInbox } from './pages/admin/AdminBookingInbox';
import { AdminAvailability } from './pages/admin/AdminAvailability';
import { AdminCalendar } from './pages/admin/AdminCalendar';
import { AdminUsers } from './pages/admin/AdminUsers';
import { AdminReports } from './pages/admin/AdminReports';
import { AdminFeedback } from './pages/admin/AdminFeedback';

const UserRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['user']}>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

const AdminRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['admin']}>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* User Routes */}
              <Route
                path="/dashboard"
                element={
                  <UserRoute>
                    <UserDashboard />
                  </UserRoute>
                }
              />
              <Route
                path="/book"
                element={
                  <UserRoute>
                    <BookAppointment />
                  </UserRoute>
                }
              />
              <Route
                path="/my-appointments"
                element={
                  <UserRoute>
                    <MyAppointments />
                  </UserRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <UserRoute>
                    <NotificationsPage />
                  </UserRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <UserRoute>
                    <ProfileSettingsPage />
                  </UserRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <UserRoute>
                    <ProfileSettingsPage />
                  </UserRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/inbox"
                element={
                  <AdminRoute>
                    <AdminBookingInbox
                      defaultFilter="PENDING"
                      pageTitle="Booking Request Inbox"
                    />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/availability"
                element={
                  <AdminRoute>
                    <AdminAvailability />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/calendar"
                element={
                  <AdminRoute>
                    <AdminCalendar />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/appointments"
                element={
                  <AdminRoute>
                    <AdminBookingInbox
                      defaultFilter="all"
                      pageTitle="All Appointments"
                    />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminRoute>
                    <AdminUsers />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <AdminRoute>
                    <AdminReports />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/feedback"
                element={
                  <AdminRoute>
                    <AdminFeedback />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <AdminRoute>
                    <ProfileSettingsPage />
                  </AdminRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
