import { useState, useEffect, useRef } from 'react'
import { getNotifications, getUnreadCount, markRead, markAllRead, deleteNotif } from '../services/api'

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount]     = useState(0)
  const [open, setOpen]                   = useState(false)
  const [loading, setLoading]             = useState(false)
  const wrapRef = useRef(null)

  // Poll unread count every 15 seconds (lightweight)
  useEffect(() => {
    const fetchCount = () =>
      getUnreadCount()
        .then(r => setUnreadCount(r.data.unread_count))
        .catch(() => {})

    fetchCount()
    const interval = setInterval(fetchCount, 15000)
    return () => clearInterval(interval)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadNotifications = async () => {
    setLoading(true)
    try {
      const r = await getNotifications()
      setNotifications(r.data)
    } catch {
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = () => {
    const next = !open
    setOpen(next)
    if (next) loadNotifications()
  }

  const handleMarkRead = async (id) => {
    await markRead(id).catch(() => {})
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: 'read' } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleMarkAll = async () => {
    await markAllRead().catch(() => {})
    setNotifications(prev => prev.map(n => ({ ...n, status: 'read' })))
    setUnreadCount(0)
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    await deleteNotif(id).catch(() => {})
    const deleted = notifications.find(n => n.id === id)
    setNotifications(prev => prev.filter(n => n.id !== id))
    if (deleted?.status === 'unread') setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const typeIcon = (type) => {
    const icons = {
      task_assigned:  'fa-tasks',
      mentioned:      'fa-at',
      comment:        'fa-comment',
      due_date:       'fa-calendar-times',
      project_update: 'fa-project-diagram',
    }
    return icons[type] || 'fa-bell'
  }

  const formatTime = (dt) => {
    try {
      const d = new Date(dt)
      const now = new Date()
      const diffMs = now - d
      const diffMins = Math.floor(diffMs / 60000)
      if (diffMins < 1)  return 'Just now'
      if (diffMins < 60) return `${diffMins}m ago`
      const diffHrs = Math.floor(diffMins / 60)
      if (diffHrs < 24)  return `${diffHrs}h ago`
      return d.toLocaleDateString('en', { month: 'short', day: 'numeric' })
    } catch { return '' }
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button className="notif-btn" onClick={handleToggle} title="Notifications">
        <i className="fas fa-bell"></i>
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown">
          {/* Header */}
          <div style={{
            padding: '12px 14px',
            borderBottom: '1px solid var(--glass-border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <strong style={{ fontSize: '0.95rem' }}>
              Notifications {unreadCount > 0 && <span style={{ color: 'var(--primary)', fontSize: '0.82rem' }}>({unreadCount} new)</span>}
            </strong>
            {unreadCount > 0 && (
              <button onClick={handleMarkAll} style={{
                background: 'none', border: 'none', color: 'var(--primary)',
                cursor: 'pointer', fontSize: '0.8rem', padding: '2px 6px'
              }}>
                Mark all read
              </button>
            )}
          </div>

          {/* Body */}
          {loading ? (
            <div style={{ padding: '28px', textAlign: 'center', color: 'var(--light-gray)' }}>
              <i className="fas fa-spinner fa-spin"></i>
            </div>
          ) : notifications.length === 0 ? (
            <div style={{ padding: '32px 14px', textAlign: 'center', color: 'var(--light-gray)' }}>
              <i className="fas fa-bell-slash" style={{ fontSize: '1.8rem', display: 'block', marginBottom: 8 }}></i>
              No notifications yet
            </div>
          ) : (
            notifications.map(n => (
              <div
                key={n.id}
                className={`notif-item ${n.status === 'unread' ? 'unread' : ''}`}
                onClick={() => n.status === 'unread' && handleMarkRead(n.id)}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}
              >
                <i className={`fas ${typeIcon(n.type)}`} style={{
                  marginTop: 2, color: n.status === 'unread' ? 'var(--primary)' : 'var(--light-gray)',
                  fontSize: '0.9rem', flexShrink: 0
                }}></i>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.87rem', lineHeight: 1.4, wordBreak: 'break-word' }}>{n.content}</div>
                  <div className="notif-time">{formatTime(n.created_at)}</div>
                </div>
                <button
                  onClick={e => handleDelete(e, n.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--light-gray)', cursor: 'pointer', padding: '0 4px', fontSize: '0.75rem', flexShrink: 0 }}
                  title="Dismiss"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
