import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getProjects, createProject, updateProject, deleteProject,
  getMyInvitations, respondInvitation,
  getMyTasks,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

/* ─── Shared ProjectForm ──────────────────────────────────── */
function ProjectForm({ initial, onSubmit, submitLabel, loading, error }) {
  const [form, setForm] = useState(
    initial || { name: '', description: '', status: 'active', start_date: '', end_date: '' }
  )
  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = { ...form }
    if (!payload.start_date) delete payload.start_date
    if (!payload.end_date)   delete payload.end_date
    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="error-message"><i className="fas fa-exclamation-circle"></i> {error}</div>}
      <div className="form-group">
        <label>Project Name <span style={{ color: 'var(--danger)' }}>*</span></label>
        <input className="form-control" placeholder="e.g. Website Redesign"
          value={form.name} onChange={set('name')} autoFocus />
      </div>
      <div className="form-group">
        <label>Description</label>
        <textarea className="form-control" rows={3} placeholder="What is this project about?"
          value={form.description} onChange={set('description')} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Start Date</label>
          <input className="form-control" type="date" value={form.start_date} onChange={set('start_date')} />
        </div>
        <div className="form-group">
          <label>End Date</label>
          <input className="form-control" type="date" value={form.end_date} onChange={set('end_date')} />
        </div>
      </div>
      <div className="form-group">
        <label>Status</label>
        <select className="form-control" value={form.status} onChange={set('status')}>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <button type="submit" className="btn btn-primary"
        style={{ width: '100%', justifyContent: 'center', marginTop: 4 }} disabled={loading}>
        {loading ? <><i className="fas fa-spinner fa-spin"></i>Saving…</> : <><i className="fas fa-save"></i>{submitLabel}</>}
      </button>
    </form>
  )
}

/* ─── Create Modal ────────────────────────────────────────── */
function CreateModal({ onClose, onCreate }) {
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const handleSubmit = async (payload) => {
    if (!payload.name?.trim()) return setError('Project name is required.')
    setLoading(true); setError('')
    try {
      const { data } = await createProject(payload)
      onCreate(data); onClose()
    } catch (err) {
      setError(err.response?.data?.name?.[0] || 'Failed to create project.')
    } finally { setLoading(false) }
  }
  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h3 className="modal-title"><i className="fas fa-folder-plus" style={{ color: 'var(--primary)', marginRight: 8 }}></i>New Project</h3>
          <button className="close-modal" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <ProjectForm onSubmit={handleSubmit} submitLabel="Create Project" loading={loading} error={error} />
        </div>
      </div>
    </div>
  )
}

/* ─── Edit Modal ──────────────────────────────────────────── */
function EditModal({ project, onClose, onUpdated }) {
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const handleSubmit = async (payload) => {
    if (!payload.name?.trim()) return setError('Project name is required.')
    setLoading(true); setError('')
    try {
      const { data } = await updateProject(project.id, payload)
      onUpdated(data); onClose()
    } catch (err) {
      setError(err.response?.data?.name?.[0] || 'Failed to update project.')
    } finally { setLoading(false) }
  }
  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h3 className="modal-title"><i className="fas fa-edit" style={{ color: 'var(--secondary)', marginRight: 8 }}></i>Edit Project</h3>
          <button className="close-modal" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <ProjectForm
            initial={{ name: project.name, description: project.description || '', status: project.status, start_date: project.start_date || '', end_date: project.end_date || '' }}
            onSubmit={handleSubmit} submitLabel="Save Changes" loading={loading} error={error}
          />
        </div>
      </div>
    </div>
  )
}

/* ─── Project Detail Modal ────────────────────────────────── */
function DetailModal({ project, onClose, onEdit, onDelete }) {
  const navigate = useNavigate()
  const { total = 0, done = 0 } = project.task_stats || {}
  const pct = project.progress || 0
  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass" style={{ maxWidth: 580 }}>
        <div className="modal-header">
          <h3 className="modal-title">{project.name}</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="btn btn-outline btn-sm" onClick={onEdit}><i className="fas fa-edit"></i>Edit</button>
            <button className="btn btn-danger btn-sm"  onClick={onDelete}><i className="fas fa-trash"></i>Delete</button>
            <button className="close-modal" onClick={onClose}>&times;</button>
          </div>
        </div>
        <div className="modal-body">
          <div style={{ marginBottom: 18 }}>
            <span className={`project-status status-${project.status}`} style={{ fontSize: '0.9rem', padding: '5px 16px' }}>
              {project.status}
            </span>
          </div>
          {[
            ['Description', project.description || 'No description.'],
            ['Created By',  project.created_by?.username || '—'],
            ['Start Date',  project.start_date || '—'],
            ['End Date',    project.end_date || '—'],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', gap: 16, marginBottom: 12, alignItems: 'flex-start' }}>
              <span style={{ width: 110, color: 'var(--light-gray)', fontSize: '0.87rem', fontWeight: 500, flexShrink: 0 }}>{label}</span>
              <span style={{ fontSize: '0.92rem', lineHeight: 1.5, flex: 1 }}>{value}</span>
            </div>
          ))}
          <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: '16px 18px', marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontWeight: 600 }}>Progress</span>
              <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{pct}%</span>
            </div>
            <div className="progress-bar" style={{ height: 10 }}>
              <div className="progress" style={{ width: `${pct}%` }}></div>
            </div>
            <div style={{ display: 'flex', gap: 24, marginTop: 12 }}>
              {[
                { icon: 'fa-tasks',        color: 'var(--primary)', label: 'Total',     val: total },
                { icon: 'fa-check-circle', color: 'var(--success)', label: 'Done',      val: done },
                { icon: 'fa-clock',        color: 'var(--warning)', label: 'Remaining', val: total - done },
              ].map(({ icon, color, label, val }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.87rem' }}>
                  <i className={`fas ${icon}`} style={{ color }}></i>
                  <span style={{ color: 'var(--light-gray)' }}>{label}:</span>
                  <strong>{val}</strong>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
            <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => { onClose(); navigate(`/project/${project.id}`) }}>
              <i className="fas fa-columns"></i>Open Board
            </button>
            <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => { onClose(); navigate(`/project/${project.id}/analytics`) }}>
              <i className="fas fa-chart-bar"></i>Analytics
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Pending Invitations Banner ──────────────────────────── */
function InvitationsBanner({ invitations, onRespond }) {
  const [responding, setResponding] = useState({})

  if (!invitations.length) return null

  const handleRespond = async (invId, action) => {
    setResponding(p => ({ ...p, [invId]: action }))
    await onRespond(invId, action)
    setResponding(p => ({ ...p, [invId]: null }))
  }

  return (
    <div style={{ marginBottom: 24 }}>
      {/* Section header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{
          background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.4)',
          borderRadius: 8, padding: '4px 12px', display: 'flex', alignItems: 'center', gap: 8
        }}>
          <i className="fas fa-envelope-open-text" style={{ color: 'var(--warning)' }}></i>
          <span style={{ fontWeight: 600, color: 'var(--warning)', fontSize: '0.92rem' }}>
            {invitations.length} Pending Team Invitation{invitations.length !== 1 ? 's' : ''}
          </span>
        </div>
        <span style={{ color: 'var(--light-gray)', fontSize: '0.83rem' }}>
          Accept to join the team and access shared projects
        </span>
      </div>

      {/* Invitation cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {invitations.map(inv => (
          <div key={inv.id} style={{
            background: 'rgba(245,158,11,0.06)',
            border: '1px solid rgba(245,158,11,0.25)',
            borderLeft: '4px solid var(--warning)',
            borderRadius: 12, padding: '14px 18px',
            display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
          }}>
            {/* Team avatar */}
            <div style={{
              width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg, var(--warning), #ef4444)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: '1.1rem',
            }}>
              {inv.team?.name?.charAt(0).toUpperCase()}
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 600, fontSize: '0.97rem', marginBottom: 3 }}>
                <span style={{ color: 'var(--secondary)' }}>{inv.invited_by?.username}</span>
                {' '}invited you to join{' '}
                <span style={{ color: 'var(--warning)' }}>"{inv.team?.name}"</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--light-gray)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <span><i className="fas fa-id-badge" style={{ marginRight: 4 }}></i>Role: <strong style={{ color: 'var(--light)' }}>{inv.role}</strong></span>
                <span><i className="fas fa-users" style={{ marginRight: 4 }}></i>{inv.team?.member_count} current member{inv.team?.member_count !== 1 ? 's' : ''}</span>
                <span><i className="fas fa-clock" style={{ marginRight: 4 }}></i>{new Date(inv.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
              </div>
              {inv.message && (
                <div style={{
                  marginTop: 6, fontSize: '0.83rem', color: 'var(--light-gray)',
                  fontStyle: 'italic', background: 'rgba(255,255,255,0.04)',
                  borderRadius: 6, padding: '5px 10px',
                }}>
                  <i className="fas fa-quote-left" style={{ marginRight: 5, fontSize: '0.7rem' }}></i>
                  {inv.message}
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button
                className="btn btn-success btn-sm"
                onClick={() => handleRespond(inv.id, 'accept')}
                disabled={!!responding[inv.id]}
                style={{ minWidth: 90 }}
              >
                {responding[inv.id] === 'accept'
                  ? <><i className="fas fa-spinner fa-spin"></i>Joining…</>
                  : <><i className="fas fa-check"></i>Accept</>}
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => handleRespond(inv.id, 'decline')}
                disabled={!!responding[inv.id]}
                style={{ minWidth: 90, color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.4)' }}
              >
                {responding[inv.id] === 'decline'
                  ? <><i className="fas fa-spinner fa-spin"></i>Declining…</>
                  : <><i className="fas fa-times"></i>Decline</>}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Main Dashboard ──────────────────────────────────────── */
export default function Dashboard() {
  const { user }      = useAuth()
  const { showToast } = useToast()
  const navigate      = useNavigate()

  const [projects,     setProjects]     = useState([])
  const [invitations,  setInvitations]  = useState([])
  const [myTasks,      setMyTasks]      = useState([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [sortBy,       setSortBy]       = useState('created_at')

  const [showCreate, setShowCreate] = useState(false)
  const [editProj,   setEditProj]   = useState(null)
  const [viewProj,   setViewProj]   = useState(null)
  const [backToView, setBackToView] = useState(false)

  /* ── Load data ── */
  useEffect(() => {
    Promise.all([
      getProjects(),
      getMyInvitations(),
      getMyTasks(),
    ])
      .then(([projRes, invRes, tasksRes]) => {
        setProjects(projRes.data)
        setInvitations(invRes.data)
        setMyTasks(tasksRes.data)
      })
      .catch(() => showToast('Failed to load data', 'fa-times-circle'))
      .finally(() => setLoading(false))
  }, [])

  /* ── Invitation response ── */
  const handleRespond = async (invId, action) => {
    try {
      const { data } = await respondInvitation(invId, action)
      setInvitations(prev => prev.filter(i => i.id !== invId))
      if (action === 'accept') {
        showToast(data.message, 'fa-check-circle')
        // Reload projects — user might now see new team projects
        const projRes = await getProjects()
        setProjects(projRes.data)
      } else {
        showToast(data.message, 'fa-times-circle')
      }
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to respond', 'fa-times-circle')
    }
  }

  /* ── Project CRUD ── */
  const handleCreate = (p) => {
    setProjects(prev => [p, ...prev])
    showToast(`"${p.name}" created!`, 'fa-folder-plus')
  }

  const handleUpdated = (updated) => {
    setProjects(prev => prev.map(p => p.id === updated.id ? updated : p))
    showToast('Project updated!', 'fa-check')
    if (backToView) { setViewProj(updated); setBackToView(false) }
  }

  const handleDelete = async (e, id, name) => {
    if (e) e.stopPropagation()
    if (!confirm(`Delete "${name}" and ALL its tasks? This cannot be undone.`)) return
    try {
      await deleteProject(id)
      setProjects(prev => prev.filter(p => p.id !== id))
      setViewProj(null)
      showToast('Project deleted', 'fa-trash')
    } catch { showToast('Delete failed', 'fa-times-circle') }
  }

  /* ── Filter + Sort ── */
  const filtered = projects
    .filter(p => {
      const s = search.toLowerCase()
      const matchSearch = !s || p.name.toLowerCase().includes(s) || (p.description || '').toLowerCase().includes(s)
      const matchStatus = !filterStatus || p.status === filterStatus
      return matchSearch && matchStatus
    })
    .sort((a, b) => {
      if (sortBy === 'name')     return a.name.localeCompare(b.name)
      if (sortBy === 'progress') return (b.progress || 0) - (a.progress || 0)
      if (sortBy === 'end_date') return new Date(a.end_date || '9999-12-31') - new Date(b.end_date || '9999-12-31')
      return new Date(b.created_at) - new Date(a.created_at)
    })

  /* ── Summary numbers ── */
  const totalTasks   = projects.reduce((s, p) => s + (p.task_stats?.total || 0), 0)
  const doneTasks    = projects.reduce((s, p) => s + (p.task_stats?.done  || 0), 0)
  const activeCount  = projects.filter(p => p.status === 'active').length
  const overdueCount = projects.filter(p => p.end_date && new Date(p.end_date) < new Date() && p.status !== 'completed').length

  const assignedToMeTasks = myTasks.filter(t => t.assigned_to?.id === user?.id)
  const assignedOpenTasks = assignedToMeTasks.filter(t => t.board_name !== 'Done')

  /* ──────────────────────────────────────────────────────── */
  return (
    <div className="dashboard">
      <div className="container">

        {/* ── Header ── */}
        <div className="dash-header">
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>My Dashboard</h2>
            <p style={{ color: 'var(--light-gray)', marginTop: 4, fontSize: '0.88rem' }}>
              {projects.length} project{projects.length !== 1 ? 's' : ''} &nbsp;·&nbsp;
              {activeCount} active &nbsp;·&nbsp;
              {doneTasks}/{totalTasks} tasks done
              {invitations.length > 0 && (
                <span style={{ color: 'var(--warning)', marginLeft: 10, fontWeight: 600 }}>
                  <i className="fas fa-envelope" style={{ marginRight: 5 }}></i>
                  {invitations.length} pending invitation{invitations.length !== 1 ? 's' : ''}
                </span>
              )}
            </p>
          </div>
          <div className="user-info">
            <div className="user-avatar">{user?.username?.charAt(0).toUpperCase()}</div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{user?.username}</h3>
              <p style={{ color: 'var(--light-gray)', fontSize: '0.82rem', textTransform: 'capitalize' }}>{user?.role}</p>
            </div>
          </div>
        </div>

        {/* ── Pending Invitations Banner ── */}
        {!loading && (
          <InvitationsBanner
            invitations={invitations}
            onRespond={handleRespond}
          />
        )}

        {/* ── Stat chips ── */}
        {!loading && projects.length > 0 && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 22, flexWrap: 'wrap' }}>
            {[
              { label: 'Total Projects', val: projects.length,                                        color: 'var(--primary)',  icon: 'fa-folder'              },
              { label: 'Active',         val: activeCount,                                             color: 'var(--success)',  icon: 'fa-play-circle'         },
              { label: 'Completed',      val: projects.filter(p => p.status === 'completed').length,  color: '#93c5fd',         icon: 'fa-check-double'        },
              { label: 'Total Tasks',    val: totalTasks,                                              color: 'var(--warning)',  icon: 'fa-tasks'               },
              { label: 'Done Tasks',     val: doneTasks,                                               color: 'var(--success)',  icon: 'fa-check-circle'        },
              { label: 'Overdue',        val: overdueCount,                                            color: 'var(--danger)',   icon: 'fa-exclamation-triangle'},
            ].map(({ label, val, color, icon }) => (
              <div key={label} style={{
                background: 'var(--glass)', border: '1px solid var(--glass-border)',
                borderRadius: 12, padding: '12px 18px', display: 'flex',
                alignItems: 'center', gap: 12, flex: '1 1 140px',
              }}>
                <i className={`fas ${icon}`} style={{ color, fontSize: '1.35rem' }}></i>
                <div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 700, color, lineHeight: 1 }}>{val}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--light-gray)', marginTop: 3 }}>{label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── My Assigned Tasks ── */}
        {!loading && (
          <div style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Tasks assigned to you</h3>
              <span style={{ color: 'var(--light-gray)', fontSize: '0.85rem' }}>
                {assignedOpenTasks.length} open / {assignedToMeTasks.length} total
              </span>
            </div>
            {assignedToMeTasks.length === 0 ? (
              <div style={{ padding: '16px', borderRadius: 10, border: '1px solid var(--glass-border)', color: 'var(--light-gray)' }}>
                No tasks assigned to you yet. Once a teammate assigns a task, it appears here.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {assignedToMeTasks.slice(0, 6).map(task => (
                  <div key={task.id} style={{ borderRadius: 10, border: '1px solid var(--glass-border)', padding: 12, background: 'var(--glass)', cursor: 'pointer' }} onClick={() => navigate(`/project/${task.project_id}`)}>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>{task.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--light-gray)' }}>
                      Project: {task.board_name || '–'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--light-gray)' }}>
                      Priority: {task.priority}
                    </div>
                    {task.due_date && (
                      <div style={{ fontSize: '0.78rem', color: task.board_name === 'Done' ? 'var(--success)' : 'var(--danger)' }}>
                        Due: {new Date(task.due_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Toolbar ── */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="search-input" style={{ flex: 2, minWidth: 200 }}
            placeholder="🔍 Search projects…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
          <select className="filter-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="created_at">Newest First</option>
            <option value="name">A → Z</option>
            <option value="progress">By Progress</option>
            <option value="end_date">By Due Date</option>
          </select>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <i className="fas fa-plus"></i>New Project
          </button>
        </div>

        {/* ── Project Grid ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px' }}>
            <div className="spinner" style={{ margin: '0 auto 16px' }}></div>
            <p style={{ color: 'var(--light-gray)' }}>Loading…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '70px', color: 'var(--light-gray)' }}>
            <i className="fas fa-folder-open" style={{ fontSize: '3rem', display: 'block', marginBottom: 16, opacity: 0.4 }}></i>
            {search || filterStatus ? 'No projects match your filters.' : 'No projects yet — create your first one!'}
          </div>
        ) : (
          <div className="projects-grid">
            {filtered.map(p => {
              const { total = 0, done = 0 } = p.task_stats || {}
              const pct      = p.progress || 0
              const isOverdue = p.end_date && new Date(p.end_date) < new Date() && p.status !== 'completed'

              return (
                <div key={p.id} className="project-card glass"
                  onClick={() => setViewProj(p)}
                  style={{ position: 'relative', cursor: 'pointer' }}>

                  {isOverdue && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                      background: 'var(--danger)', borderRadius: '16px 16px 0 0' }} />
                  )}

                  <div className="project-header">
                    <h3 className="project-title">{p.name}</h3>
                    <span className={`project-status status-${p.status}`}>{p.status}</span>
                  </div>

                  <div className="project-meta">
                    <span><i className="fas fa-tasks"></i>{done}/{total}</span>
                    {p.end_date && (
                      <span style={{ color: isOverdue ? 'var(--danger)' : undefined }}>
                        <i className={`fas fa-calendar${isOverdue ? '-times' : ''}`}></i>{p.end_date}
                      </span>
                    )}
                    <span><i className="fas fa-user"></i>{p.created_by?.username}</span>
                  </div>

                  <p style={{
                    color: 'var(--light-gray)', fontSize: '0.87rem', lineHeight: 1.55, marginBottom: 6,
                    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                  }}>
                    {p.description || 'No description provided.'}
                  </p>

                  <div className="progress-bar">
                    <div className="progress" style={{ width: `${pct}%` }}></div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <span style={{ fontSize: '0.8rem', color: pct === 100 ? 'var(--success)' : 'var(--light-gray)', fontWeight: pct === 100 ? 700 : 400 }}>
                      {pct === 100 ? '✅ Complete' : `${pct}% done`}
                    </span>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button className="btn btn-outline btn-sm" title="Open board"
                        onClick={e => { e.stopPropagation(); navigate(`/project/${p.id}`) }}>
                        <i className="fas fa-columns"></i>
                      </button>
                      <button className="btn btn-outline btn-sm" title="Analytics"
                        onClick={e => { e.stopPropagation(); navigate(`/project/${p.id}/analytics`) }}>
                        <i className="fas fa-chart-bar"></i>
                      </button>
                      <button className="btn btn-outline btn-sm" title="Edit"
                        onClick={e => { e.stopPropagation(); setEditProj(p) }}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="btn btn-danger btn-sm" title="Delete"
                        onClick={e => handleDelete(e, p.id, p.name)}>
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}
      {viewProj && (
        <DetailModal
          project={viewProj}
          onClose={() => setViewProj(null)}
          onEdit={() => { setBackToView(true); setEditProj(viewProj); setViewProj(null) }}
          onDelete={() => handleDelete(null, viewProj.id, viewProj.name)}
        />
      )}
      {editProj && (
        <EditModal
          project={editProj}
          onClose={() => { setEditProj(null); setBackToView(false) }}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  )
}
