import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { registerUser } from '../services/api'

export default function RegisterPage() {
  const [form, setForm]       = useState({ username: '', email: '', password: '', role: 'member' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const navigate              = useNavigate()

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Password must be at least 6 characters.')
    setLoading(true)
    try {
      await registerUser(form)
      navigate('/login')
    } catch (err) {
      const d = err.response?.data
      setError(d?.email?.[0] || d?.username?.[0] || d?.password?.[0] || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2><i className="fas fa-user-plus"></i> Create Account</h2>

        {error && <div className="error-message"><i className="fas fa-exclamation-circle"></i> {error}</div>}

        <div className="input-group">
          <i className="fas fa-user"></i>
          <input name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
        </div>
        <div className="input-group">
          <i className="fas fa-envelope"></i>
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
        </div>
        <div className="input-group">
          <i className="fas fa-lock"></i>
          <input name="password" type="password" placeholder="Password (min 6 chars)" value={form.password} onChange={handleChange} required />
        </div>
        <div className="input-group">
          <i className="fas fa-id-badge"></i>
          <select name="role" value={form.role} onChange={handleChange}>
            <option value="member">Member</option>
            <option value="admin">Admin</option>
            <option value="viewer">Viewer (Read-only)</option>
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading
            ? <><i className="fas fa-spinner fa-spin"></i>Creating…</>
            : <><i className="fas fa-user-plus"></i>Create Account</>}
        </button>

        <p>Already have an account? <Link to="/login">Login</Link></p>
        <p style={{ marginTop: 8 }}>
          <Link to="/" style={{ color: 'var(--light-gray)', fontSize: '0.88rem' }}>
            <i className="fas fa-arrow-left"></i> Back to Home
          </Link>
        </p>
      </form>
    </div>
  )
}
