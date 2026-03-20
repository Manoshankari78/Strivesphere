import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const [form, setForm]     = useState({ username: '', password: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const { login }           = useAuth()
  const navigate            = useNavigate()

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.username, form.password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid username or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2><i className="fas fa-sign-in-alt"></i> Welcome Back</h2>

        {error && <div className="error-message"><i className="fas fa-exclamation-circle"></i> {error}</div>}

        <div className="input-group">
          <i className="fas fa-user"></i>
          <input name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
        </div>
        <div className="input-group">
          <i className="fas fa-lock"></i>
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? <><i className="fas fa-spinner fa-spin"></i>Logging in…</> : <><i className="fas fa-sign-in-alt"></i>Login</>}
        </button>

        <p>Don't have an account? <Link to="/register">Sign Up</Link></p>
        <p style={{ marginTop: 8 }}><Link to="/" style={{ color: 'var(--light-gray)', fontSize: '0.88rem' }}><i className="fas fa-arrow-left"></i> Back to Home</Link></p>
      </form>
    </div>
  )
}
