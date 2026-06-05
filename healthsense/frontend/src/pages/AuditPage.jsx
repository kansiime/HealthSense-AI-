import { useEffect, useState } from 'react'
import api from '../services/api'
import { Shield } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const ACTION_COLOR = {
  'user.create': '#10B981', 'user.update': '#F59E0B', 'user.deactivate': '#EF4444',
  'alert.resolve': '#028090', 'report.create': '#6366F1',
}

export default function AuditPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/audit/?limit=200').then(r => { setLogs(r.data); setLoading(false) })
  }, [])

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Audit Log</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>All user actions tracked for accountability</p>
      </div>
      <div className="card">
        {loading ? <p style={{ padding: 20, color: 'var(--gray-400)' }}>Loading…</p> : (
          <table>
            <thead>
              <tr><th>Time</th><th>User</th><th>Role</th><th>Action</th><th>Resource</th><th>Detail</th><th>IP</th></tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>No audit logs yet.</td></tr>
              ) : logs.map(l => (
                <tr key={l.id}>
                  <td style={{ fontSize: 11, color: 'var(--gray-400)', whiteSpace: 'nowrap' }}>
                    {l.created_at ? formatDistanceToNow(new Date(l.created_at), { addSuffix: true }) : '—'}
                  </td>
                  <td style={{ fontSize: 12 }}>{l.user_name || '—'}</td>
                  <td><span style={{ fontSize: 11, color: 'var(--gray-400)' }}>{l.role}</span></td>
                  <td>
                    <span style={{ fontSize: 11, fontWeight: 700, color: ACTION_COLOR[l.action] || 'var(--teal)', background: (ACTION_COLOR[l.action] || 'var(--teal)') + '15', padding: '2px 7px', borderRadius: 20 }}>
                      {l.action}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{l.resource}</td>
                  <td style={{ fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.detail}</td>
                  <td style={{ fontSize: 11, color: 'var(--gray-400)' }}>{l.ip_address || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
