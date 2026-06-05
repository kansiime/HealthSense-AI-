import { useEffect, useState } from 'react'
import api from '../services/api'
import { Plus, Phone, MapPin } from 'lucide-react'

export default function WorkersPage() {
  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', village: '', district_name: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const load = () => {
    api.get('/workers/').then(r => { setWorkers(r.data); setLoading(false) })
  }
  useEffect(() => { load() }, [])

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/workers/', form)
      setMsg('Worker added!')
      setForm({ name: '', phone: '', village: '', district_name: '' })
      setShowForm(false)
      load()
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Error saving')
    }
    setSaving(false)
  }

  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, marginBottom: 4 }}>Health Workers</h1>
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Community health workers registered in the platform</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={14} /> Add Worker
        </button>
      </div>

      {showForm && (
        <div className="card animate-fade" style={{ marginBottom: 20, maxWidth: 520 }}>
          <h3 style={{ marginBottom: 16, fontSize: 15 }}>Register New Worker</h3>
          <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label>Full Name</label>
              <input value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="Jane Nakato" required />
            </div>
            <div>
              <label>Phone Number</label>
              <input value={form.phone} onChange={e => setForm(p => ({...p, phone: e.target.value}))} placeholder="+256700123456" required />
            </div>
            <div>
              <label>Village</label>
              <input value={form.village} onChange={e => setForm(p => ({...p, village: e.target.value}))} placeholder="Nakawa Village" />
            </div>
            <div>
              <label>District</label>
              <input value={form.district_name} onChange={e => setForm(p => ({...p, district_name: e.target.value}))} placeholder="Kampala" required />
            </div>
            <div style={{ gridColumn: '1/-1', display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add Worker'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
          {msg && <p style={{ marginTop: 8, fontSize: 13, color: msg.includes('Error') ? 'var(--red)' : 'var(--green)' }}>{msg}</p>}
        </div>
      )}

      <div className="card">
        {loading ? <p style={{ color: 'var(--gray-400)', padding: 16 }}>Loading…</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Phone</th><th>Village</th><th>District</th></tr>
            </thead>
            <tbody>
              {workers.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>No workers yet. Add your first worker above.</td></tr>
              ) : workers.map(w => (
                <tr key={w.id}>
                  <td style={{ fontWeight: 500 }}>{w.name}</td>
                  <td style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Phone size={12} color="var(--gray-400)" />{w.phone}</td>
                  <td>{w.village || '—'}</td>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><MapPin size={12} color="var(--teal)" />{w.district || '—'}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
