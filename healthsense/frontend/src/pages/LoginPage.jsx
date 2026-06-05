import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { Activity, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [tab, setTab] = useState('login')
  const [email, setEmail] = useState('admin@healthsense.ai')
  const [password, setPassword] = useState('healthsense2024')
  const [name, setName] = useState('')
  const [orgName, setOrgName] = useState('')
  const [showPw, setShowPw] = useState(false)
  const { login, register, isLoading, error } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    let ok
    if (tab === 'login') ok = await login(email, password)
    else ok = await register(email, name, password, orgName)
    if (ok) navigate('/dashboard')
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: 'linear-gradient(135deg, var(--navy) 0%, #0D2A45 100%)',
    }}>
      {/* Left panel */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ maxWidth: 440, color: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 40 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--mint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={26} color="white" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 700 }}>HealthSense AI</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', letterSpacing: 1 }}>COMMUNITY HEALTH INTELLIGENCE</div>
            </div>
          </div>
          <h1 style={{ fontSize: 38, fontFamily: 'var(--font-head)', fontWeight: 700, lineHeight: 1.2, marginBottom: 16 }}>
            Predict outbreaks.<br />
            <span style={{ color: 'var(--mint)' }}>Save lives.</span>
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 15, lineHeight: 1.7 }}>
            AI-powered surveillance platform for community health workers, district offices, and NGOs across East Africa.
          </p>
          <div style={{ display: 'flex', gap: 24, marginTop: 40 }}>
            {[['50K+', 'VHTs Supported'], ['146', 'Uganda Districts'], ['Real-time', 'Outbreak Alerts']].map(([val, lbl]) => (
              <div key={lbl}>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--mint)' }}>{val}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div style={{ width: 460, background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 28, background: 'var(--gray-50)', borderRadius: 8, padding: 4 }}>
            {['login', 'register'].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, padding: '9px', border: 'none', borderRadius: 6, cursor: 'pointer',
                fontFamily: 'var(--font-main)', fontSize: 13, fontWeight: 600,
                background: tab === t ? 'white' : 'transparent',
                color: tab === t ? 'var(--navy)' : 'var(--gray-400)',
                boxShadow: tab === t ? 'var(--shadow)' : 'none',
                transition: 'all 0.15s',
              }}>
                {t === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {tab === 'register' && (
              <>
                <div>
                  <label>Full Name</label>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Dr. Sarah Namugga" required />
                </div>
                <div>
                  <label>Organization Name</label>
                  <input value={orgName} onChange={e => setOrgName(e.target.value)} placeholder="UNICEF Uganda" required />
                </div>
              </>
            )}
            <div>
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@healthsense.ai" required />
            </div>
            <div>
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {error && <div style={{ background: '#FEE2E2', color: '#DC2626', padding: '10px 12px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
            <button className="btn btn-primary" type="submit" disabled={isLoading} style={{ marginTop: 4, justifyContent: 'center', padding: '12px' }}>
              {isLoading ? 'Please wait…' : tab === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {tab === 'login' && (
            <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12, color: 'var(--gray-400)' }}>
              Demo: admin@healthsense.ai / healthsense2024
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
