import { useState, useEffect } from 'react'
import {
  getTeams, createTeam, deleteTeam,
  inviteMember, removeMember,
  getTeamInvitations, revokeInvitation,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

/* ─── Create Team Modal ───────────────────────────────────── */
function CreateTeamModal({ onClose, onCreate }) {
  const [form, setForm]     = useState({ name: '', description: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Team name is required.')
    setLoading(true); setError('')
    try {
      const { data } = await createTeam(form)
      onCreate(data); onClose()
    } catch (err) {
      setError(err.response?.data?.name?.[0] || 'Failed to create team.')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3 className="modal-title"><i className="fas fa-users" style={{ color: 'var(--primary)', marginRight: 8 }}></i>New Team</h3>
          <button className="close-modal" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Team Name *</label>
              <input className="form-control" placeholder="e.g. Dev Team"
                value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} autoFocus />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea className="form-control" placeholder="What does this team work on?"
                value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading ? <><i className="fas fa-spinner fa-spin"></i>Creating…</> : <><i className="fas fa-plus"></i>Create Team</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ─── Invite Modal ────────────────────────────────────────── */
function InviteModal({ teamId, teamName, onClose, onSent }) {
  const [form, setForm]     = useState({ identifier: '', role: 'member', message: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.identifier.trim()) return setError('Please enter a username or email.')
    setLoading(true); setError('')
    try {
      const payload = {
        role:    form.role,
        message: form.message.trim(),
      }
      // Pass as email if contains @, else as username
      if (form.identifier.includes('@')) payload.email    = form.identifier.trim()
      else                               payload.username = form.identifier.trim()

      const { data } = await inviteMember(teamId, payload)
      onSent(data)
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send invitation.')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass" style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <h3 className="modal-title"><i className="fas fa-paper-plane" style={{ color: 'var(--secondary)', marginRight: 8 }}></i>Send Invitation</h3>
          <button className="close-modal" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          {/* Info box */}
          <div style={{
            background: 'rgba(41,98,255,0.08)', border: '1px solid rgba(41,98,255,0.25)',
            borderRadius: 10, padding: '12px 16px', marginBottom: 18, fontSize: '0.87rem',
          }}>
            <i className="fas fa-info-circle" style={{ color: 'var(--primary)', marginRight: 8 }}></i>
            An <strong>in-app notification</strong> and <strong>email</strong> will be sent to the user.
            They must <strong>accept</strong> the invitation from their Dashboard before joining <em>{teamName}</em>.
          </div>

          {error && <div className="error-message"><i className="fas fa-exclamation-circle"></i> {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Username or Email *</label>
              <input className="form-control" placeholder="Enter username or email address"
                value={form.identifier} onChange={e => setForm(p => ({ ...p, identifier: e.target.value }))} autoFocus />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select className="form-control" value={form.role}
                onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Personal Message <span style={{ color: 'var(--light-gray)', fontWeight: 400 }}>(optional)</span></label>
              <textarea className="form-control" rows={2}
                placeholder="Why are you inviting them? Any context…"
                value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading
                ? <><i className="fas fa-spinner fa-spin"></i>Sending…</>
                : <><i className="fas fa-paper-plane"></i>Send Invitation</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ─── Pending Invitations Panel ───────────────────────────── */
function PendingInvitationsPanel({ teamId, teamName }) {
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading]         = useState(true)
  const { showToast }                 = useToast()

  useEffect(() => {
    getTeamInvitations(teamId)
      .then(r => setInvitations(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [teamId])

  const handleRevoke = async (invId, username) => {
    if (!confirm(`Revoke invitation for ${username}?`)) return
    try {
      await revokeInvitation(teamId, invId)
      setInvitations(prev => prev.filter(i => i.id !== invId))
      showToast(`Invitation for ${username} revoked`, 'fa-times')
    } catch { showToast('Failed to revoke', 'fa-times-circle') }
  }

  const pending  = invitations.filter(i => i.status === 'pending')
  const accepted = invitations.filter(i => i.status === 'accepted')
  const declined = invitations.filter(i => i.status === 'declined')

  const statusColor = { pending: 'var(--warning)', accepted: 'var(--success)', declined: 'var(--danger)' }
  const statusIcon  = { pending: 'fa-clock', accepted: 'fa-check-circle', declined: 'fa-times-circle' }

  if (loading) return (
    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--light-gray)', fontSize: '0.87rem' }}>
      <i className="fas fa-spinner fa-spin"></i> Loading invitations…
    </div>
  )

  if (!invitations.length) return (
    <div style={{ padding: '16px', color: 'var(--light-gray)', fontSize: '0.87rem', textAlign: 'center' }}>
      <i className="fas fa-envelope-open" style={{ fontSize: '1.5rem', display: 'block', marginBottom: 8, opacity: 0.4 }}></i>
      No invitations sent yet.
    </div>
  )

  return (
    <div style={{ marginTop: 16 }}>
      {/* Summary */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        {[
          { label: 'Pending',  count: pending.length,  color: 'var(--warning)' },
          { label: 'Accepted', count: accepted.length, color: 'var(--success)' },
          { label: 'Declined', count: declined.length, color: 'var(--danger)'  },
        ].map(({ label, count, color }) => (
          <span key={label} style={{
            background: `${color}22`, border: `1px solid ${color}44`,
            borderRadius: 20, padding: '3px 12px', fontSize: '0.82rem', fontWeight: 600, color,
          }}>
            {count} {label}
          </span>
        ))}
      </div>

      {/* Invitation list */}
      {invitations.map(inv => (
        <div key={inv.id} style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '10px 14px', borderRadius: 10, marginBottom: 8,
          background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)',
          flexWrap: 'wrap',
        }}>
          {/* Avatar */}
          <div style={{
            width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: '0.9rem',
          }}>
            {inv.invited_user?.username?.charAt(0).toUpperCase()}
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 140 }}>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{inv.invited_user?.username}</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--light-gray)' }}>
              {inv.invited_user?.email} &nbsp;·&nbsp; Role: {inv.role} &nbsp;·&nbsp;
              {new Date(inv.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
            </div>
          </div>

          {/* Status badge */}
          <span style={{
            fontSize: '0.78rem', fontWeight: 600, padding: '3px 10px', borderRadius: 20,
            background: `${statusColor[inv.status]}22`,
            color: statusColor[inv.status],
            border: `1px solid ${statusColor[inv.status]}44`,
          }}>
            <i className={`fas ${statusIcon[inv.status]}`} style={{ marginRight: 5 }}></i>
            {inv.status}
          </span>

          {/* Revoke (only for pending) */}
          {inv.status === 'pending' && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => handleRevoke(inv.id, inv.invited_user?.username)}
              style={{ color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.35)' }}
              title="Revoke invitation"
            >
              <i className="fas fa-ban"></i> Revoke
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

/* ─── Main TeamPage ───────────────────────────────────────── */
export default function TeamPage() {
  const { user }      = useAuth()
  const { showToast } = useToast()

  const [teams,       setTeams]       = useState([])
  const [activeTeam,  setActiveTeam]  = useState(null)
  const [activeTab,   setActiveTab]   = useState('members') // 'members' | 'invitations'
  const [loading,     setLoading]     = useState(true)
  const [showCreate,  setShowCreate]  = useState(false)
  const [showInvite,  setShowInvite]  = useState(false)

  useEffect(() => {
    getTeams()
      .then(r => setTeams(r.data))
      .catch(() => showToast('Failed to load teams', 'fa-times-circle'))
      .finally(() => setLoading(false))
  }, [])

  const handleDeleteTeam = async (teamId, name) => {
    if (!confirm(`Delete team "${name}"? This cannot be undone.`)) return
    try {
      await deleteTeam(teamId)
      setTeams(prev => prev.filter(t => t.id !== teamId))
      if (activeTeam?.id === teamId) setActiveTeam(null)
      showToast('Team deleted', 'fa-trash')
    } catch { showToast('Delete failed', 'fa-times-circle') }
  }

  const handleRemoveMember = async (userId, username) => {
    if (!confirm(`Remove ${username} from the team?`)) return
    try {
      await removeMember(activeTeam.id, userId)
      setActiveTeam(prev => ({
        ...prev,
        members: prev.members.filter(m => m.user.id !== userId),
      }))
      showToast(`${username} removed`, 'fa-user-minus')
    } catch { showToast('Failed to remove member', 'fa-times-circle') }
  }

  const handleInviteSent = ({ message }) => {
    showToast(message || 'Invitation sent!', 'fa-paper-plane')
    // Switch to invitations tab so user sees the new pending invite
    setActiveTab('invitations')
  }

  const roleBadge = (role) => (
    <span className={`role-badge role-${role}`}>{role}</span>
  )

  return (
    <div className="teams-page">
      <div className="container">

        {/* ── Page header ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: '1.7rem', fontWeight: 700 }}>My Teams</h2>
            <p style={{ color: 'var(--light-gray)', marginTop: 4, fontSize: '0.9rem' }}>
              Manage your team workspaces &amp; invitations
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <i className="fas fa-plus"></i>New Team
          </button>
        </div>

        {/* ── Teams list ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px' }}>
            <div className="spinner" style={{ margin: '0 auto' }}></div>
          </div>
        ) : teams.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '70px', color: 'var(--light-gray)' }}>
            <i className="fas fa-users" style={{ fontSize: '3rem', display: 'block', marginBottom: 16, opacity: 0.4 }}></i>
            No teams yet. Create your first one!
          </div>
        ) : (
          teams.map(team => {
            const isOwner   = team.created_by?.id === user?.id
            const isExpanded = activeTeam?.id === team.id

            return (
              <div key={team.id} style={{ marginBottom: 16 }}>
                {/* Team card */}
                <div className="team-card glass">
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 4 }}>{team.name}</h3>
                    <p style={{ color: 'var(--light-gray)', fontSize: '0.87rem' }}>
                      {team.description || 'No description'} &nbsp;·&nbsp;
                      <strong>{team.member_count}</strong> member{team.member_count !== 1 ? 's' : ''} &nbsp;·&nbsp;
                      Created by <strong>{team.created_by?.username}</strong>
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-outline btn-sm"
                      onClick={() => {
                        if (isExpanded) { setActiveTeam(null) }
                        else { setActiveTeam(team); setActiveTab('members') }
                      }}>
                      <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'}`}></i>
                      {isExpanded ? 'Collapse' : 'Manage'}
                    </button>
                    {isOwner && (
                      <button className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteTeam(team.id, team.name)}>
                        <i className="fas fa-trash"></i>
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded panel */}
                {isExpanded && (
                  <div style={{
                    background: 'rgba(30,41,59,0.5)', border: '1px solid var(--glass-border)',
                    borderTop: 'none', borderRadius: '0 0 16px 16px', padding: '0 20px 20px',
                  }}>
                    {/* Tabs */}
                    <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--glass-border)', marginBottom: 16 }}>
                      {[
                        { key: 'members',     label: 'Members',     icon: 'fa-users',          count: activeTeam?.members?.length },
                        { key: 'invitations', label: 'Invitations', icon: 'fa-envelope-open',  count: null },
                      ].map(tab => (
                        <button key={tab.key}
                          onClick={() => setActiveTab(tab.key)}
                          style={{
                            background: 'none', border: 'none', padding: '12px 20px', cursor: 'pointer',
                            color: activeTab === tab.key ? 'var(--primary)' : 'var(--light-gray)',
                            borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
                            fontWeight: activeTab === tab.key ? 600 : 400,
                            fontSize: '0.9rem', transition: 'all 0.2s',
                          }}>
                          <i className={`fas ${tab.icon}`} style={{ marginRight: 7 }}></i>
                          {tab.label}
                          {tab.count != null && (
                            <span style={{
                              marginLeft: 7, background: 'var(--gray)', borderRadius: 10,
                              padding: '1px 7px', fontSize: '0.76rem',
                            }}>{tab.count}</span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* ── Members Tab ── */}
                    {activeTab === 'members' && (
                      <>
                        <div className="members-grid">
                          {(activeTeam.members || []).map(m => (
                            <div key={m.id} className="member-card glass">
                              <div className="member-avatar-lg">{m.user?.username?.charAt(0).toUpperCase()}</div>
                              <div style={{ flex: 1 }}>
                                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 3 }}>{m.user?.username}</h4>
                                <p style={{ color: 'var(--light-gray)', fontSize: '0.82rem', marginBottom: 5 }}>{m.user?.email}</p>
                                {roleBadge(m.role)}
                              </div>
                              {m.user?.id !== user?.id && (
                                <button
                                  onClick={() => handleRemoveMember(m.user.id, m.user.username)}
                                  title="Remove member"
                                  style={{ background: 'none', border: 'none', color: 'var(--light-gray)', cursor: 'pointer', padding: 4, transition: 'color 0.2s' }}
                                  onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                                  onMouseLeave={e => e.currentTarget.style.color = 'var(--light-gray)'}
                                >
                                  <i className="fas fa-user-minus"></i>
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        <button className="btn btn-outline btn-sm"
                          style={{ marginTop: 16 }}
                          onClick={() => setShowInvite(true)}>
                          <i className="fas fa-paper-plane"></i>Send Invitation
                        </button>
                      </>
                    )}

                    {/* ── Invitations Tab ── */}
                    {activeTab === 'invitations' && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <p style={{ color: 'var(--light-gray)', fontSize: '0.87rem' }}>
                            Invitations sent to people to join <strong>{activeTeam.name}</strong>
                          </p>
                          <button className="btn btn-primary btn-sm" onClick={() => setShowInvite(true)}>
                            <i className="fas fa-paper-plane"></i>Send Invitation
                          </button>
                        </div>
                        <PendingInvitationsPanel
                          key={activeTeam.id + activeTab}
                          teamId={activeTeam.id}
                          teamName={activeTeam.name}
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* ── Modals ── */}
      {showCreate && (
        <CreateTeamModal
          onClose={() => setShowCreate(false)}
          onCreate={t => { setTeams(prev => [t, ...prev]); showToast(`Team "${t.name}" created!`, 'fa-users') }}
        />
      )}
      {showInvite && activeTeam && (
        <InviteModal
          teamId={activeTeam.id}
          teamName={activeTeam.name}
          onClose={() => setShowInvite(false)}
          onSent={handleInviteSent}
        />
      )}
    </div>
  )
}
