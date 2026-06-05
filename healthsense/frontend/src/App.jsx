import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './store/authStore'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import DonorDashboard from './pages/DonorDashboard'
import FieldWorkerDashboard from './pages/FieldWorkerDashboard'
import AlertsPage from './pages/AlertsPage'
import ReportsPage from './pages/ReportsPage'
import WorkersPage from './pages/WorkersPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SubmitReportPage from './pages/SubmitReportPage'
import UsersPage from './pages/UsersPage'
import AuditPage from './pages/AuditPage'

function PrivateRoute({ children }) {
  const token = useAuthStore(s => s.token)
  return token ? children : <Navigate to="/login" replace />
}

// Renders the right dashboard based on role
function RoleDashboard() {
  const user = useAuthStore(s => s.user)
  const type = user?.dashboard_type
  if (type === 'donor')       return <DonorDashboard />
  if (type === 'vht' || type === 'health_worker') return <FieldWorkerDashboard />
  return <DashboardPage />
}

// Guards a route: redirects to /dashboard if user lacks the nav key
function Guard({ navKey, children }) {
  const canAccess = useAuthStore(s => s.canAccess)
  return canAccess(navKey) ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  const { token, fetchMe } = useAuthStore()
  useEffect(() => { if (token) fetchMe() }, [token])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"  element={<RoleDashboard />} />
          <Route path="alerts"     element={<Guard navKey="alerts"><AlertsPage /></Guard>} />
          <Route path="analytics"  element={<Guard navKey="analytics"><AnalyticsPage /></Guard>} />
          <Route path="reports"    element={<Guard navKey="reports"><ReportsPage /></Guard>} />
          <Route path="workers"    element={<Guard navKey="workers"><WorkersPage /></Guard>} />
          <Route path="submit"     element={<Guard navKey="submit"><SubmitReportPage /></Guard>} />
          <Route path="my-reports" element={<Guard navKey="my_reports"><ReportsPage /></Guard>} />
          <Route path="users"      element={<Guard navKey="users"><UsersPage /></Guard>} />
          <Route path="audit"      element={<Guard navKey="audit"><AuditPage /></Guard>} />
          <Route path="*"          element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
