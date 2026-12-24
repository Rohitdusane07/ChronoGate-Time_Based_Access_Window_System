import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppDataProvider } from '@/context/AppDataContext';
import { ToastProvider } from '@/context/ToastContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { RequireAuth, RequireAdmin, RedirectIfAuth } from '@/routes/guards';

const Login = lazy(() => import('@/pages/auth/Login'));
const Register = lazy(() => import('@/pages/auth/Register'));
const UserDashboard = lazy(() => import('@/pages/user/UserDashboard'));
const MyAccess = lazy(() => import('@/pages/user/MyAccess'));
const AccessHistory = lazy(() => import('@/pages/user/AccessHistory'));
const Notifications = lazy(() => import('@/pages/user/Notifications'));
const Settings = lazy(() => import('@/pages/user/Settings'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const UserManagement = lazy(() => import('@/pages/admin/UserManagement'));
const AccessWindows = lazy(() => import('@/pages/admin/AccessWindows'));
const AccessLogs = lazy(() => import('@/pages/admin/AccessLogs'));

function PageFallback() {
  return (
    <div style={{ padding: 24 }}>
      <div className="skeleton" style={{ height: 180, borderRadius: 12 }} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppDataProvider>
          <ToastProvider>
            <BrowserRouter>
              <div className="app-shell">
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/login" element={<RedirectIfAuth><Login /></RedirectIfAuth>} />
                    <Route path="/register" element={<RedirectIfAuth><Register /></RedirectIfAuth>} />
                    <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
                      <Route path="/" element={<DashboardSwitch />} />
                      <Route path="/my-access" element={<MyAccess />} />
                      <Route path="/access-windows" element={<AccessWindows />} />
                      <Route path="/users" element={<RequireAdmin><UserManagement /></RequireAdmin>} />
                      <Route path="/logs" element={<AccessLogs />} />
                      <Route path="/history" element={<AccessHistory />} />
                      <Route path="/notifications" element={<Notifications />} />
                      <Route path="/settings" element={<Settings />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </div>
            </BrowserRouter>
          </ToastProvider>
        </AppDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

function DashboardSwitch() {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? <AdminDashboard /> : <UserDashboard />;
}
