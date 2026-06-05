import { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuthStore } from '../store/authStore'
import { CheckCircle, AlertCircle, Send, ClipboardList } from 'lucide-react'

export default function FieldWorkerDashboard() {
  const { user } = useAuthStore()
  const [myReports, setMyReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ malaria: 0, diarrhea: 0, pneumonia: 0, cholera: 0, measles: 0, typhoid: 0, other: 0, deaths: 0, notes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    api.get('/reports/?limit=10').then(r => { setMyReports(r.data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const f = k => e => setForm(p => ({ ...p, [k]: parseInt(e.target.value) || 0 }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true); setResult(null)
    try {
      await api.post('/reports/', { ...form, worker_phone: user?.phone || '' })
      setResult({ ok: true, msg: 'Report submitted successfully! Thank you.' })
      setForm({ malaria: 0, diarrhea: 0, pneumonia: 0, cholera: 0, measles: 0, typhoid: 0, other: 0, deaths: 0, notes: '' })
    } catch (err) {
      setResult({ ok: false, msg: err.response?.data?.detail || 'Submission failed. Please try again.' })
    }
    setSubmitting(false)
  }

  const total = Object.entries(form).filter(([k]) => !['notes', 'deaths'].includes(k)).reduce((s, [, v]) => s + v, 0)

  return (
    <div style={{ padding: 20, maxWidth: 560, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ background: 'var(--navy)', borderRadius: 12, padding: '20px 22px', marginBottom: 20, color: 'white' }}>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>Welcome back,</div>
        <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-head)' }}>{user?.name}</div>
        <div style={{ fontSize: 12, color: 'var(--mint)', marginTop: 4 }}>{user?.role_label} · {user?.dashboard_type === 'vht' ? 'Village Health Team' : 'Community Health Worker'}</div>
      </div>

      {/* Report form */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Send size={16} color="var(--teal)" />
          <h3 style={{ fontSize: 15 }}>Submit Weekly Report</h3>
        </div>

        <form onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 12 }}>
            {[
              { key: 'malaria',   label: 'Malaria',    warn: false },
              { key: 'diarrhea',  label: 'Diarrhea',   warn: false },
              { key: 'pneumonia', label: 'Pneumonia',  warn: false },
              { key: 'typhoid',   label: 'Typhoid',    warn: false },
              { key: 'cholera',   label: 'Cholera ⚠️', warn: true },
              { key: 'measles',   label: 'Measles ⚠️', warn: true },
            ].map(({ key, label, warn }) => (
              <div key={key}>
                <label style={{ color: warn ? 'var(--red)' : undefined }}>{label}</label>
                <input type="number" min="0" value={form[key]} onChange={f(key)}
                  style={{ borderColor: warn && form[key] > 0 ? 'var(--red)' : undefined }} />
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div><label>Other illness</label><input type="number" min="0" value={form.other} onChange={f('other')} /></div>
            <div><label>Deaths</label><input type="number" min="0" value={form.deaths} onChange={f('deaths')} style={{ borderColor: form.deaths > 0 ? 'var(--red)' : undefined }} /></div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label>Notes / Observations</label>
            <textarea value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} rows={2} placeholder="Any unusual symptoms or observations…" />
          </div>

          {(form.cholera > 0 || form.measles > 0) && (
            <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12, color: '#991B1B' }}>
              ⚠️ Cholera or measles cases detected. This will trigger an immediate alert to your district officer.
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--gray-400)' }}>Total cases: <strong style={{ color: 'var(--navy)' }}>{total}</strong></span>
            <button className="btn btn-primary" type="submit" disabled={submitting} style={{ padding: '10px 24px' }}>
              {submitting ? 'Submitting…' : 'Submit Report'}
            </button>
          </div>
        </form>

        {result && (
          <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, background: result.ok ? '#F0FDF4' : '#FEF2F2', border: `1px solid ${result.ok ? '#BBF7D0' : '#FECACA'}`, display: 'flex', gap: 8, alignItems: 'center' }}>
            {result.ok ? <CheckCircle size={16} color="var(--green)" /> : <AlertCircle size={16} color="var(--red)" />}
            <span style={{ fontSize: 13, color: result.ok ? '#065F46' : '#991B1B' }}>{result.msg}</span>
          </div>
        )}
      </div>

      {/* Recent submissions */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <ClipboardList size={16} color="var(--teal)" />
          <h3 style={{ fontSize: 15 }}>Recent Submissions</h3>
        </div>
        {loading ? <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Loading…</p> : myReports.length === 0 ? (
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No reports yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {myReports.slice(0, 5).map(r => (
              <div key={r.id} style={{ background: 'var(--gray-50)', borderRadius: 8, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{r.village || 'Village'}</div>
                  <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>
                    Malaria: {r.malaria} · Diarrhea: {r.diarrhea} · Total: {r.total_cases}
                  </div>
                </div>
                <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                  {r.report_date ? new Date(r.report_date).toLocaleDateString() : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
