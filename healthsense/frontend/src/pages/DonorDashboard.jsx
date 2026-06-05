import { useEffect, useState } from 'react'
import api from '../services/api'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts'
import { Activity, TrendingDown, Users, MapPin } from 'lucide-react'

const DISEASE_COLORS = ['#028090','#02C39A','#F59E0B','#7C3AED','#EF4444','#6366F1']

export default function DonorDashboard() {
  const [data, setData] = useState(null)
  const [trends, setTrends] = useState({})

  useEffect(() => {
    api.get('/dashboard/summary').then(r => setData(r.data))
    api.get('/analytics/trends?weeks=8').then(r => setTrends(r.data))
  }, [])

  if (!data) return <div style={{ padding: 32, color: 'var(--gray-400)' }}>Loading…</div>

  const diseases = ['malaria','diarrhea','pneumonia','cholera','measles','typhoid']
  const pieData = Object.entries(data.disease_breakdown || {}).map(([k,v],i) => ({ name: k, value: v, fill: DISEASE_COLORS[i] })).filter(d => d.value > 0)

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FCE7F3', border: '1px solid #F9A8D4', borderRadius: 8, padding: '6px 14px', marginBottom: 12 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#EC4899' }}>DONOR PARTNER VIEW</span>
        </div>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Health Programme Overview</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Aggregated, anonymised data — Uganda Community Health Surveillance</p>
      </div>

      {/* Key impact stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { icon: Activity,    label: 'Cases Tracked This Week', value: data.stats?.weekly_cases,    color: '#EC4899' },
          { icon: Users,       label: 'Active Health Workers',    value: data.stats?.active_workers,  color: '#028090' },
          { icon: MapPin,      label: 'Districts Covered',        value: data.hotspots?.length || 10, color: '#F59E0B' },
          { icon: TrendingDown,label: 'Reports This Month',       value: data.stats?.monthly_reports, color: '#10B981' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="card animate-fade" style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 11, color: 'var(--gray-400)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'var(--font-head)', color: 'var(--navy)' }}>{value ?? '—'}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 16, marginBottom: 16 }}>
        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: 15 }}>Weekly Case Trend (8 Weeks)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.weekly_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F0F3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Line type="monotone" dataKey="cases" stroke="#EC4899" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: 15 }}>Disease Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {pieData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Pie>
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Geographic reach */}
      <div className="card">
        <h3 style={{ marginBottom: 14, fontSize: 15 }}>Geographic Reach — District Coverage</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
          {(data.hotspots || []).map((h, i) => (
            <div key={h.district} style={{ background: 'var(--gray-50)', borderRadius: 8, padding: '10px 12px', borderLeft: `3px solid ${i < 2 ? '#EF4444' : '#028090'}` }}>
              <div style={{ fontSize: 11, color: 'var(--gray-400)', marginBottom: 2 }}>{h.district}</div>
              <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-head)' }}>{h.cases}</div>
              <div style={{ fontSize: 10, color: 'var(--gray-400)' }}>cases / week</div>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 14, fontSize: 11, color: 'var(--gray-400)', fontStyle: 'italic' }}>
          All data is aggregated at district level. No personally identifiable information is displayed in this view.
        </p>
      </div>
    </div>
  )
}
