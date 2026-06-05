// ReportsPage.jsx
import { useEffect, useState } from 'react'
import api from '../services/api'
import { formatDistanceToNow } from 'date-fns'

export default function ReportsPage() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/reports/?limit=100').then(r => { setReports(r.data); setLoading(false) })
  }, [])

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Health Reports</h1>
        <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>All submitted community health worker reports</p>
      </div>
      <div className="card">
        {loading ? <p style={{ color: 'var(--gray-400)', padding: 16 }}>Loading…</p> : (
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Village</th><th>Source</th>
                <th>Malaria</th><th>Diarrhea</th><th>Pneumonia</th>
                <th>Cholera</th><th>Total</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>No reports yet. Submit your first report.</td></tr>
              ) : reports.map(r => (
                <tr key={r.id}>
                  <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>
                    {r.report_date ? formatDistanceToNow(new Date(r.report_date), { addSuffix: true }) : '—'}
                  </td>
                  <td>{r.village || '—'}</td>
                  <td><span className="badge badge-low">{r.source}</span></td>
                  <td style={{ fontWeight: r.malaria > 5 ? 700 : 400, color: r.malaria > 5 ? 'var(--teal)' : 'inherit' }}>{r.malaria}</td>
                  <td>{r.diarrhea}</td>
                  <td>{r.pneumonia}</td>
                  <td style={{ color: r.cholera > 0 ? 'var(--red)' : 'inherit', fontWeight: r.cholera > 0 ? 700 : 400 }}>{r.cholera}</td>
                  <td style={{ fontWeight: 600 }}>{r.total_cases}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
