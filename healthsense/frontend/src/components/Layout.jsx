import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import {
  LayoutDashboard, Bell, FileText, Users, BarChart2,
  ClipboardPlus, LogOut, Activity, Settings, Shield,
  Building2, TrendingUp, BookOpen, Eye, UserCog, MapPin
} from 'lucide-react'

const NAV_ITEMS = {
  dashboard:     { label: 'Dashboard',     icon: LayoutDashboard, path: '/dashboard' },
  alerts:        { label: 'Alerts',        icon: Bell,            path: '/alerts' },
  analytics:     { label: 'Analytics',     icon: BarChart2,       path: '/analytics' },
  reports:       { label: 'Reports',       icon: FileText,        path: '/reports' },
  workers:       { label: 'Workers',       icon: Users,           path: '/workers' },
  submit:        { label: 'Submit Report', icon: ClipboardPlus,   path: '/submit' },
  my_reports:    { label: 'My Reports',    icon: BookOpen,        path: '/my-reports' },
  users:         { label: 'Users',         icon: UserCog,         path: '/users' },
  organizations: { label: 'Organisations', icon: Building2,       path: '/organizations' },
  districts:     { label: 'Districts',     icon: MapPin,          path: '/districts' },
  forecasting:   { label: 'Forecasting',   icon: TrendingUp,      path: '/analytics' },
  donor_reports: { label: 'Donor Reports', icon: Eye,             path: '/donor-reports' },
  system:        { label: 'System Config', icon: Settings,        path: '/system' },
  audit:         { label: 'Audit Log',     icon: Shield,          path: '/audit' },
}

const ROLE_META = {
  admin:           { bg: '#7C3AED', label: 'System Admin' },
  it_admin:        { bg: '#6366F1', label: 'IT Admin' },
  ministry:        { bg: '#028090', label: 'Ministry of Health' },
  district_officer:{ bg: '#F59E0B', label: 'District Officer' },
  ngo_analyst:     { bg: '#10B981', label: 'NGO Analyst' },
  health_worker:   { bg: '#02C39A', label: 'Health Worker' },
  vht:             { bg: '#84CC16', label: 'VHT' },
  donor_viewer:    { bg: '#EC4899', label: 'Donor / Viewer' },
}

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const nav = user?.nav || []
  const meta = ROLE_META[user?.role] || { bg: 'var(--teal)', label: user?.role || 'User' }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--gray-50)' }}>
      <aside style={{ width: 224, background: 'var(--navy)', color: 'white', display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 100 }}>
        <div style={{ padding: '22px 18px 14px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--mint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={18} color="white" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>HealthSense AI</div>
              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', letterSpacing: 1 }}>HEALTH INTELLIGENCE</div>
            </div>
          </div>
        </div>

        <div style={{ margin: '10px 12px 4px', padding: '6px 10px', borderRadius: 6, background: meta.bg + '22', border: `1px solid ${meta.bg}44` }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: meta.bg, letterSpacing: 0.5 }}>{meta.label.toUpperCase()}</div>
        </div>

        <nav style={{ flex: 1, padding: '4px 10px', overflowY: 'auto' }}>
          {nav.map(key => {
            const item = NAV_ITEMS[key]
            if (!item) return null
            const Icon = item.icon
            return (
              <NavLink key={key} to={item.path} style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '8px 10px', borderRadius: 7, marginBottom: 1,
                color: isActive ? 'white' : 'rgba(255,255,255,0.5)',
                background: isActive ? meta.bg + '28' : 'transparent',
                textDecoration: 'none', fontSize: 13, fontWeight: 500,
                borderLeft: isActive ? `3px solid ${meta.bg}` : '3px solid transparent',
                transition: 'all 0.12s',
              })}>
                <Icon size={15} />{item.label}
              </NavLink>
            )
          })}
        </nav>

        <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginBottom: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginBottom: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</div>
          <button onClick={() => { logout(); navigate('/login') }} className="btn btn-ghost" style={{ width: '100%', color: 'rgba(255,255,255,0.45)', borderColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', fontSize: 12 }}>
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>
      <main style={{ marginLeft: 224, flex: 1, minHeight: '100vh', overflow: 'auto' }}><Outlet /></main>
    </div>
  )
}
