import { useEffect, useState } from 'react'
import api from '../services/api'
import { AlertTriangle, CheckCircle, Filter } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const SEV_COLOR = { critical: '#7C3AED', high: '#EF4444', medium: '#F59E0B', low: '#10B981' }

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([])
  const [filter, setFilter] = useState('active')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get(`/alerts/?status=${filter}`).then(r => { setAlerts(r.data); setLoading(false) })
  }

  useEffect(() => { load() }, [filter])

  const resolve = async (id) => {
    await api.patch(`/alerts/${id}/resolve`)
    load()
  }

  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, marginBottom: 4 }}>Outbreak Alerts</h1>
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>AI-generated alerts from disease surveillance</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['active', 'resolved'].map(s => (
            <button key={s} onClick={() => setFilter(s)} className={`btn ${filter === s ? 'btn-primary' : 'btn-ghost'}`}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? <p style={{ color: 'var(--gray-400)' }}>Loading alerts…</p> : (
        alerts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <CheckCircle size={40} color="var(--green)" style={{ margin: '0 auto 12px' }} />
            <h3>No {filter} alerts</h3>
            <p style={{ color: 'var(--gray-400)', fontSize: 13, marginTop: 6 }}>
              {filter === 'active' ? 'All districts are within normal ranges.' : 'No resolved alerts yet.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {alerts.map(a => (
              <div key={a.id} className="card animate-fade" style={{ borderLeft: `4px solid ${SEV_COLOR[a.severity]}`, padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <AlertTriangle size={16} color={SEV_COLOR[a.severity]} />
                      <span style={{ fontWeight: 700, fontSize: 15, fontFamily: 'var(--font-head)' }}>
                        {a.disease?.charAt(0).toUpperCase() + a.disease?.slice(1)} — {a.district || 'Unknown District'}
                      </span>
                      <span className={`badge badge-${a.severity}`}>{a.severity}</span>
                      <span className={`badge badge-${a.status}`}>{a.status}</span>
                    </div>
                    <p style={{ color: 'var(--gray-600)', fontSize: 13, lineHeight: 1.6, marginBottom: 10 }}>{a.message}</p>
                    <div style={{ display: 'flex', gap: 20, fontSize: 12, color: 'var(--gray-400)' }}>
                      <span>Current: <strong style={{ color: 'var(--navy)' }}>{a.current_count} cases</strong></span>
                      <span>Baseline: <strong style={{ color: 'var(--navy)' }}>{a.baseline_count} avg</strong></span>
                      {a.triggered_at && <span>Triggered: <strong style={{ color: 'var(--navy)' }}>{formatDistanceToNow(new Date(a.triggered_at), { addSuffix: true })}</strong></span>}
                    </div>
                  </div>
                  {a.status === 'active' && (
                    <button onClick={() => resolve(a.id)} className="btn btn-ghost" style={{ marginLeft: 16, flexShrink: 0 }}>
                      <CheckCircle size={14} /> Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}
