import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppDataProvider } from '@/context/AppDataContext';
import { ToastProvider } from '@/context/ToastContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import UserDashboard from '@/pages/user/UserDashboard';
import MyAccess from '@/pages/user/MyAccess';
import AccessHistory from '@/pages/user/AccessHistory';
import Notifications from '@/pages/user/Notifications';
import Settings from '@/pages/user/Settings';
import AdminDashboard from '@/pages/admin/AdminDashboard';
import UserManagement from '@/pages/admin/UserManagement';
import AccessWindows from '@/pages/admin/AccessWindows';
import AccessLogs from '@/pages/admin/AccessLogs';
import { RequireAuth, RequireAdmin, RedirectIfAuth } from '@/routes/guards';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppDataProvider>
          <ToastProvider>
            <BrowserRouter>
              <div className="app-shell">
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
