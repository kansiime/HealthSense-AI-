import { useEffect, useState } from 'react'
import api from '../services/api'
import { useAuthStore } from '../store/authStore'
import { Plus, UserCheck, UserX, Edit2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const ROLES = [
  { value: 'admin',           label: 'System Admin',      color: '#7C3AED' },
  { value: 'it_admin',        label: 'IT Admin',          color: '#6366F1' },
  { value: 'ministry',        label: 'Ministry of Health',color: '#028090' },
  { value: 'district_officer',label: 'District Officer',  color: '#F59E0B' },
  { value: 'ngo_analyst',     label: 'NGO Analyst',       color: '#10B981' },
  { value: 'health_worker',   label: 'Health Worker',     color: '#02C39A' },
  { value: 'vht',             label: 'VHT',               color: '#84CC16' },
  { value: 'donor_viewer',    label: 'Donor / Viewer',    color: '#EC4899' },
]

export default function UsersPage() {
  const { user: me, hasPermission } = useAuthStore()
  const [users, setUsers] = useState([])
  const [districts, setDistricts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [form, setForm] = useState({ email: '', name: '', password: '', role: 'health_worker', district_id: '', phone: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const [filterRole, setFilterRole] = useState('all')

  const canWrite = hasPermission('users:write')
  const canDelete = hasPermission('users:delete')

  const load = async () => {
    setLoading(true)
    const [ur, dr] = await Promise.all([api.get('/users/'), api.get('/analytics/districts').catch(() => ({ data: [] }))])
    setUsers(ur.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setMsg(null)
    try {
      if (editUser) {
        await api.patch(`/users/${editUser.id}`, { name: form.name, role: form.role, district_id: form.district_id || null })
        setMsg({ ok: true, text: 'User updated.' })
      } else {
        await api.post('/users/', form)
        setMsg({ ok: true, text: 'User created successfully.' })
      }
      setShowForm(false); setEditUser(null)
      setForm({ email: '', name: '', password: '', role: 'health_worker', district_id: '', phone: '' })
      load()
    } catch (err) {
      setMsg({ ok: false, text: err.response?.data?.detail || 'Error saving user' })
    }
    setSaving(false)
  }

  const deactivate = async (userId) => {
    if (!confirm('Deactivate this user?')) return
    await api.delete(`/users/${userId}`)
    load()
  }

  const startEdit = (u) => {
    setEditUser(u)
    setForm({ email: u.email, name: u.name, password: '', role: u.role, district_id: u.district_id || '' })
    setShowForm(true)
  }

  const filtered = filterRole === 'all' ? users : users.filter(u => u.role === filterRole)

  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, marginBottom: 4 }}>User Management</h1>
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>Manage accounts and role-based access control</p>
        </div>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditUser(null); setForm({ email: '', name: '', password: '', role: 'health_worker', district_id: '', phone: '' }) }}>
            <Plus size={14} /> Add User
          </button>
        )}
      </div>

      {/* Role filter chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {[{ value: 'all', label: 'All', color: 'var(--gray-400)' }, ...ROLES].map(r => (
          <button key={r.value} onClick={() => setFilterRole(r.value)} style={{
            padding: '4px 12px', borderRadius: 20, border: `1.5px solid ${filterRole === r.value ? r.color : 'var(--gray-100)'}`,
            background: filterRole === r.value ? r.color + '18' : 'white',
            color: filterRole === r.value ? r.color : 'var(--gray-400)',
            fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>{r.label} {r.value !== 'all' ? `(${users.filter(u => u.role === r.value).length})` : `(${users.length})`}</button>
        ))}
      </div>

      {/* Create/edit form */}
      {showForm && (
        <div className="card animate-fade" style={{ marginBottom: 20, maxWidth: 560 }}>
          <h3 style={{ marginBottom: 16, fontSize: 15 }}>{editUser ? 'Edit User' : 'Create New User'}</h3>
          <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label>Full Name</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label>Role</label>
              <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                {ROLES.filter(r => me?.role === 'admin' || !['admin', 'it_admin'].includes(r.value)).map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            {!editUser && <>
              <div>
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
              </div>
              <div>
                <label>Password</label>
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required minLength={8} />
              </div>
            </>}
            <div>
              <label>Phone (optional)</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+256700000000" />
            </div>
            <div style={{ gridColumn: '1/-1', display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editUser ? 'Update User' : 'Create User'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); setEditUser(null) }}>Cancel</button>
            </div>
          </form>
          {msg && <p style={{ marginTop: 10, fontSize: 13, color: msg.ok ? 'var(--green)' : 'var(--red)' }}>{msg.text}</p>}
        </div>
      )}

      {/* Users table */}
      <div className="card">
        {loading ? <p style={{ padding: 20, color: 'var(--gray-400)' }}>Loading…</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th>{canWrite && <th>Actions</th>}</tr>
            </thead>
            <tbody>
              {filtered.map(u => {
                const roleInfo = ROLES.find(r => r.value === u.role)
                return (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 500 }}>{u.name} {u.id === me?.id && <span style={{ fontSize: 11, color: 'var(--teal)' }}>(you)</span>}</td>
                    <td style={{ color: 'var(--gray-400)', fontSize: 12 }}>{u.email}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: (roleInfo?.color || '#ccc') + '18', color: roleInfo?.color || '#ccc' }}>
                        {u.role_label || u.role}
                      </span>
                    </td>
                    <td>
                      {u.is_active
                        ? <span className="badge badge-resolved">Active</span>
                        : <span className="badge badge-high">Inactive</span>}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>
                      {u.last_login ? formatDistanceToNow(new Date(u.last_login), { addSuffix: true }) : 'Never'}
                    </td>
                    {canWrite && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => startEdit(u)} className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }}><Edit2 size={12} /></button>
                          {canDelete && u.id !== me?.id && u.is_active && (
                            <button onClick={() => deactivate(u.id)} className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11, color: 'var(--red)', borderColor: '#fecaca' }}><UserX size={12} /></button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
