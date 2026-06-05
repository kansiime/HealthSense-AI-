import { useState } from 'react'
import api from '../services/api'
import { MessageSquare, ClipboardList, CheckCircle } from 'lucide-react'

export default function SubmitReportPage() {
  const [tab, setTab] = useState('form')
  const [form, setForm] = useState({ worker_phone: '', malaria: 0, diarrhea: 0, pneumonia: 0, cholera: 0, measles: 0, typhoid: 0, other: 0, deaths: 0, village: '', notes: '' })
  const [smsPhone, setSmsPhone] = useState('')
  const [smsText, setSmsText] = useState('REPORT malaria 5 diarrhea 3 VILLAGE Nakawa')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const submitForm = async (e) => {
    e.preventDefault()
    setLoading(true); setResult(null)
    try {
      const { data } = await api.post('/reports/', form)
      setResult({ success: true, message: `Report submitted! ID: ${data.id}. Total cases: ${data.total_cases}` })
    } catch (err) {
      setResult({ success: false, message: err.response?.data?.detail || 'Error submitting report' })
    }
    setLoading(false)
  }

  const submitSMS = async (e) => {
    e.preventDefault()
    setLoading(true); setResult(null)
    try {
      const { data } = await api.post(`/sms/manual?phone=${encodeURIComponent(smsPhone)}&text=${encodeURIComponent(smsText)}`)
      setResult({ success: true, message: `SMS parsed & submitted! ${JSON.stringify(data.parsed)}` })
    } catch (err) {
      setResult({ success: false, message: err.response?.data?.detail || 'Error' })
    }
    setLoading(false)
  }

  const f = (k) => (e) => setForm(p => ({...p, [k]: e.target.type === 'number' ? parseInt(e.target.value) || 0 : e.target.value}))

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Submit Health Report</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Manual entry or SMS simulation</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: 'var(--gray-100)', borderRadius: 8, padding: 4, width: 'fit-content' }}>
        {[['form', ClipboardList, 'Web Form'], ['sms', MessageSquare, 'SMS Simulator']].map(([t, Icon, label]) => (
          <button key={t} onClick={() => setTab(t)} style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '9px 16px', border: 'none', borderRadius: 6, cursor: 'pointer',
            fontFamily: 'var(--font-main)', fontSize: 13, fontWeight: 600,
            background: tab === t ? 'white' : 'transparent',
            color: tab === t ? 'var(--navy)' : 'var(--gray-400)',
            boxShadow: tab === t ? 'var(--shadow)' : 'none',
          }}>
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {tab === 'form' ? (
        <div className="card animate-fade" style={{ maxWidth: 580 }}>
          <form onSubmit={submitForm} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label>Worker Phone Number</label>
              <input value={form.worker_phone} onChange={f('worker_phone')} placeholder="+256700000001" required />
              <p style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 4 }}>Must be registered in the Workers section</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {['malaria', 'diarrhea', 'pneumonia', 'cholera', 'measles', 'typhoid'].map(d => (
                <div key={d}>
                  <label style={{ color: d === 'cholera' || d === 'measles' ? 'var(--red)' : undefined }}>{d} {d === 'cholera' || d === 'measles' ? '⚠️' : ''}</label>
                  <input type="number" min="0" value={form[d]} onChange={f(d)} />
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label>Other cases</label>
                <input type="number" min="0" value={form.other} onChange={f('other')} />
              </div>
              <div>
                <label>Deaths</label>
                <input type="number" min="0" value={form.deaths} onChange={f('deaths')} />
              </div>
            </div>
            <div>
              <label>Village</label>
              <input value={form.village} onChange={f('village')} placeholder="Nakawa" />
            </div>
            <div>
              <label>Notes</label>
              <textarea value={form.notes} onChange={f('notes')} placeholder="Additional observations…" rows={3} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ justifyContent: 'center', padding: 12 }}>
              {loading ? 'Submitting…' : 'Submit Report'}
            </button>
          </form>
        </div>
      ) : (
        <div className="card animate-fade" style={{ maxWidth: 520 }}>
          <h3 style={{ marginBottom: 6, fontSize: 15 }}>SMS Format Simulator</h3>
          <p style={{ fontSize: 12, color: 'var(--gray-400)', marginBottom: 16 }}>
            Simulates an incoming SMS from Africa's Talking. Format:<br />
            <code style={{ background: 'var(--gray-50)', padding: '2px 6px', borderRadius: 4 }}>REPORT malaria 5 diarrhea 2 cholera 1 VILLAGE Nakawa</code>
          </p>
          <form onSubmit={submitSMS} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label>Worker Phone</label>
              <input value={smsPhone} onChange={e => setSmsPhone(e.target.value)} placeholder="+256700000001" required />
            </div>
            <div>
              <label>SMS Text</label>
              <textarea value={smsText} onChange={e => setSmsText(e.target.value)} rows={3} required />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ justifyContent: 'center', padding: 12 }}>
              {loading ? 'Processing…' : 'Send SMS Report'}
            </button>
          </form>
        </div>
      )}

      {result && (
        <div className="card animate-fade" style={{ maxWidth: 580, marginTop: 16, background: result.success ? '#F0FDF4' : '#FEF2F2', border: `1px solid ${result.success ? '#BBF7D0' : '#FECACA'}` }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            {result.success && <CheckCircle size={18} color="var(--green)" style={{ flexShrink: 0, marginTop: 2 }} />}
            <p style={{ fontSize: 13, color: result.success ? '#065F46' : '#991B1B', lineHeight: 1.5 }}>{result.message}</p>
          </div>
        </div>
      )}
    </div>
  )
}
