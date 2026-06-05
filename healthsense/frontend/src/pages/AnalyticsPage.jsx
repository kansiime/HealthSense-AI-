import { useEffect, useState } from 'react'
import api from '../services/api'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, Cell, ReferenceLine } from 'recharts'

const DISEASES = ['malaria', 'diarrhea', 'pneumonia', 'cholera', 'measles', 'typhoid']
const COLORS = { malaria: '#028090', diarrhea: '#02C39A', pneumonia: '#F59E0B', cholera: '#7C3AED', measles: '#EF4444', typhoid: '#6366F1' }

export default function AnalyticsPage() {
  const [trends, setTrends] = useState({})
  const [forecast, setForecast] = useState(null)
  const [selectedDisease, setSelectedDisease] = useState('malaria')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/analytics/trends?weeks=12').then(r => { setTrends(r.data); setLoading(false) })
  }, [])

  useEffect(() => {
    setForecast(null)
    api.get(`/analytics/forecast/${selectedDisease}`).then(r => setForecast(r.data))
  }, [selectedDisease])

  // Combine all diseases into one dataset for multi-line chart
  const allWeeks = trends?.malaria?.map(d => d.week) || []
  const combinedData = allWeeks.map((week, i) => {
    const point = { week }
    DISEASES.forEach(d => { point[d] = trends[d]?.[i]?.count || 0 })
    return point
  })

  // Forecast chart data
  const forecastChartData = [
    ...(forecast?.historical?.map(d => ({ week: d.ds.slice(5), actual: d.y })) || []),
    ...(forecast?.forecast?.map(d => ({
      week: d.week?.slice(5),
      predicted: d.predicted,
      lower: d.lower,
      upper: d.upper,
    })) || []),
  ]

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Analytics & Forecasting</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Historical trends and AI-powered disease predictions</p>
      </div>

      {/* Multi-disease trend */}
      <div className="card animate-fade" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 16, fontSize: 15 }}>All Disease Trends — Last 12 Weeks</h3>
        {loading ? <p style={{ color: 'var(--gray-400)' }}>Loading…</p> : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={combinedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F0F3" />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {DISEASES.map(d => (
                <Line key={d} type="monotone" dataKey={d} stroke={COLORS[d]} strokeWidth={2} dot={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Forecast */}
      <div className="card animate-fade">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>4-Week Forecast</h3>
            <p style={{ fontSize: 12, color: 'var(--gray-400)' }}>AI prediction using Prophet time-series model</p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {DISEASES.map(d => (
              <button key={d} onClick={() => setSelectedDisease(d)} className="btn" style={{
                fontSize: 12, padding: '5px 10px',
                background: selectedDisease === d ? COLORS[d] : 'var(--gray-50)',
                color: selectedDisease === d ? 'white' : 'var(--gray-400)',
                border: `1.5px solid ${selectedDisease === d ? COLORS[d] : 'var(--gray-100)'}`,
              }}>{d}</button>
            ))}
          </div>
        </div>

        {!forecast ? (
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Loading forecast… (requires 8+ weeks of data)</p>
        ) : forecast.forecast?.length === 0 ? (
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Not enough historical data for forecasting yet. Add more weekly reports.</p>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={forecastChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0F0F3" />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="actual"    stroke={COLORS[selectedDisease]} strokeWidth={2.5} dot={{ r: 3 }} name="Actual" />
              <Line type="monotone" dataKey="predicted" stroke={COLORS[selectedDisease]} strokeWidth={2} strokeDasharray="6 3" dot={false} name="Forecast" />
              <Line type="monotone" dataKey="upper"     stroke={COLORS[selectedDisease]} strokeWidth={1} strokeDasharray="2 4" dot={false} name="Upper bound" opacity={0.5} />
              <Line type="monotone" dataKey="lower"     stroke={COLORS[selectedDisease]} strokeWidth={1} strokeDasharray="2 4" dot={false} name="Lower bound" opacity={0.5} />
            </LineChart>
          </ResponsiveContainer>
        )}

        {forecast?.forecast?.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 16 }}>
            {forecast.forecast.map((f, i) => (
              <div key={i} style={{ background: 'var(--gray-50)', borderRadius: 8, padding: '10px 14px', borderTop: `3px solid ${COLORS[selectedDisease]}` }}>
                <div style={{ fontSize: 11, color: 'var(--gray-400)', marginBottom: 4 }}>Week {i + 1}</div>
                <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-head)', color: 'var(--navy)' }}>{f.predicted}</div>
                <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>{f.lower}–{f.upper} range</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
