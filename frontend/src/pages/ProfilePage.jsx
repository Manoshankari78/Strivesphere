import { useState, useEffect } from 'react'
import { getProfile, updateProfile } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const { showToast }     = useToast()
  const [form, setForm]   = useState({ username: '', email: '', first_name: '', last_name: '', role: 'member' })
  const [avatarFile, setAvatarFile] = useState(null)
  const [loading, setLoading]       = useState(false)
  const [message, setMessage]       = useState('')

  useEffect(() => {
    getProfile().then(r => {
      const u = r.data
      setForm({
        username:   u.username   || '',
        email:      u.email      || '',
        first_name: u.first_name || '',
        last_name:  u.last_name  || '',
        role:       u.role       || 'member',
      })
    })
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      if (avatarFile) fd.append('avatar', avatarFile)
      const { data } = await updateProfile(fd)
      setUser(data)
      setMessage('Profile updated successfully!')
      showToast('Profile saved', 'fa-check')
    } catch (err) {
      const d = err.response?.data
      showToast(d?.username?.[0] || d?.email?.[0] || 'Update failed', 'fa-times-circle')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-card glass">
          {/* Avatar */}
          <div className="profile-avatar-big">
            {user?.username?.charAt(0).toUpperCase()}
          </div>
          <h2 style={{ textAlign: 'center', marginBottom: 24, fontSize: '1.5rem' }}>My Profile</h2>

          {message && <div className="success-message"><i className="fas fa-check-circle"></i> {message}</div>}

          <form onSubmit={handleSave}>
            <div className="form-row">
              <div className="form-group">
                <label>First Name</label>
                <input className="form-control" value={form.first_name}
                  onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Last Name</label>
                <input className="form-control" value={form.last_name}
                  onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Username</label>
              <input className="form-control" value={form.username}
                onChange={e => setForm(p => ({ ...p, username: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input className="form-control" type="email" value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select className="form-control" value={form.role}
                onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                <option value="admin">Admin</option>
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <div className="form-group">
              <label>Upload Avatar</label>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                <i className="fas fa-image"></i>
                {avatarFile ? avatarFile.name : 'Choose image…'}
                <input type="file" accept="image/*" hidden onChange={e => setAvatarFile(e.target.files[0])} />
              </label>
            </div>
            <button type="submit" className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading ? <><i className="fas fa-spinner fa-spin"></i>Saving…</> : <><i className="fas fa-save"></i>Save Changes</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
