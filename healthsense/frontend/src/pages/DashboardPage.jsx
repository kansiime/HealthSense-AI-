import { useEffect, useState } from 'react'
import api from '../services/api'
import { AlertTriangle, Activity, FileText, Users, TrendingUp, MapPin } from 'lucide-react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const SEVERITY_COLOR = { critical: '#7C3AED', high: '#EF4444', medium: '#F59E0B', low: '#10B981' }
const DISEASE_COLORS = { malaria: '#028090', diarrhea: '#02C39A', pneumonia: '#F59E0B', cholera: '#7C3AED', measles: '#EF4444', typhoid: '#6366F1' }

function StatCard({ icon: Icon, label, value, color = 'var(--teal)', sub }) {
  return (
    <div className="card animate-fade" style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
      <div style={{ width: 44, height: 44, borderRadius: 10, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={20} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 12, color: 'var(--gray-400)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</div>
        <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--font-head)', color: 'var(--navy)', lineHeight: 1.2 }}>{value}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/summary').then(r => { setData(r.data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ padding: 32, color: 'var(--gray-400)' }}>Loading dashboard…</div>
  if (!data) return <div style={{ padding: 32, color: 'var(--red)' }}>Failed to load. Make sure the backend is running.</div>

  const { stats, disease_breakdown, weekly_trend, recent_alerts, hotspots } = data

  const diseaseData = Object.entries(disease_breakdown || {}).map(([k, v]) => ({ name: k, count: v, color: DISEASE_COLORS[k] }))

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Overview</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Real-time community health intelligence</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard icon={Activity}      label="Cases This Week"    value={stats.weekly_cases}    color="var(--teal)"   sub="All diseases combined" />
        <StatCard icon={AlertTriangle} label="Active Alerts"      value={stats.active_alerts}   color="var(--red)"    sub="Outbreak detections" />
        <StatCard icon={FileText}      label="Reports This Month" value={stats.monthly_reports} color="var(--mint)"   sub="Submitted reports" />
        <StatCard icon={Users}         label="Active Workers"     value={stats.active_workers}  color="#6366F1"       sub="Reported in 30 days" />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Weekly trend */}
        <div className="card animate-fade">
          <h3 style={{ marginBottom: 16, fontSize: 15 }}>Weekly Case Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={weekly_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F0F3" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E0F0F3' }} />
              <Line type="monotone" dataKey="cases" stroke="var(--teal)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--teal)' }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Disease breakdown */}
        <div className="card animate-fade">
          <h3 style={{ marginBottom: 16, fontSize: 15 }}>Disease Breakdown (This Week)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={diseaseData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F0F3" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#64748B' }} width={72} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {diseaseData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Active alerts */}
        <div className="card animate-fade">
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>Recent Alerts</h3>
          {recent_alerts.length === 0 ? (
            <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No active alerts. All clear! ✅</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recent_alerts.map(a => (
                <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: 'var(--gray-50)', borderRadius: 8, borderLeft: `3px solid ${SEVERITY_COLOR[a.severity]}` }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                      <span className={`badge badge-${a.severity}`}>{a.severity}</span>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{a.disease}</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--gray-400)', lineHeight: 1.4 }}>{a.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hotspots */}
        <div className="card animate-fade">
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>District Hotspots (Last 7 Days)</h3>
          {hotspots.length === 0 ? (
            <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No data yet. Add some reports.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {hotspots.map((h, i) => {
                const max = hotspots[0].cases
                return (
                  <div key={h.district}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={12} color="var(--teal)" />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{h.district}</span>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: i === 0 ? 'var(--red)' : 'var(--teal)' }}>{h.cases}</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--gray-100)', borderRadius: 3 }}>
                      <div style={{ height: '100%', width: `${(h.cases / max) * 100}%`, background: i === 0 ? 'var(--red)' : 'var(--teal)', borderRadius: 3, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
