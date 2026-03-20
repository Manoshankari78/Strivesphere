import { useState, useEffect } from 'react'
import {
  getComments, postComment,
  getActivityLog, getAttachments,
  uploadFile, deleteAttachment,
  deleteTask, updateTask,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

/* ─── helpers ──────────────────────────────────────────── */
const FILE_ICONS = {
  pdf:  { cls: 'fa-file-pdf',     color: 'var(--danger)'    },
  doc:  { cls: 'fa-file-word',    color: '#93c5fd'          },
  docx: { cls: 'fa-file-word',    color: '#93c5fd'          },
  jpg:  { cls: 'fa-file-image',   color: 'var(--secondary)' },
  jpeg: { cls: 'fa-file-image',   color: 'var(--secondary)' },
  png:  { cls: 'fa-file-image',   color: 'var(--secondary)' },
  gif:  { cls: 'fa-file-image',   color: 'var(--secondary)' },
  zip:  { cls: 'fa-file-archive', color: 'var(--warning)'   },
  rar:  { cls: 'fa-file-archive', color: 'var(--warning)'   },
  xls:  { cls: 'fa-file-excel',   color: 'var(--success)'   },
  xlsx: { cls: 'fa-file-excel',   color: 'var(--success)'   },
}
function fileIcon(name = '') {
  const ext = name.split('.').pop().toLowerCase()
  return FILE_ICONS[ext] || { cls: 'fa-file', color: 'var(--light-gray)' }
}

function renderMentions(text = '') {
  return text.split(/(@\w+)/g).map((part, i) =>
    part.startsWith('@')
      ? <strong key={i} style={{ color: 'var(--primary)' }}>{part}</strong>
      : part
  )
}

function fmt(dt) {
  if (!dt) return ''
  try {
    const d = new Date(dt)
    const now = new Date()
    const diff = now - d
    const mins = Math.floor(diff / 60000)
    if (mins < 1)   return 'Just now'
    if (mins < 60)  return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24)   return `${hrs}h ago`
    return d.toLocaleDateString('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch { return dt }
}

/* ─── TaskModal ─────────────────────────────────────────── */
export default function TaskModal({ task, onClose, onDeleted, onUpdated, boards = [], users = [] }) {
  const { user }      = useAuth()
  const { showToast } = useToast()

  const [comments,    setComments]    = useState([])
  const [activity,    setActivity]    = useState([])
  const [attachments, setAttachments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [posting,     setPosting]     = useState(false)
  const [editing,     setEditing]     = useState(false)
  const [saving,      setSaving]      = useState(false)
  const [deleting,    setDeleting]    = useState(false)
  const [uploading,   setUploading]   = useState(false)

  // Edit form mirrors the current task
  const [editForm, setEditForm] = useState({})

  // Populate edit form whenever task changes
  useEffect(() => {
    if (!task) return
    setEditForm({
      title:          task.title || '',
      description:    task.description || '',
      board_id:       task.board_id || boards[0]?.id || '',
      priority:       task.priority || 'medium',
      assigned_to_id: task.assigned_to?.id || '',
      due_date:       task.due_date ? task.due_date.slice(0, 16) : '',
      labels:         Array.isArray(task.labels) ? task.labels.join(', ') : '',
    })
    setEditing(false)
    setComments([])
    setActivity([])
    setAttachments([])

    // Fetch side data
    getComments(task.id).then(r => setComments(r.data)).catch(() => {})
    getAttachments(task.id).then(r => setAttachments(r.data)).catch(() => {})
    if (task.project_id) {
      getActivityLog(task.project_id).then(r => setActivity(r.data)).catch(() => {})
    }
  }, [task?.id])

  if (!task) return null

  const setField = (key) => (e) => setEditForm(p => ({ ...p, [key]: e.target.value }))

  /* ── Post comment ─────────────────────────────────────── */
  const handlePostComment = async () => {
    if (!commentText.trim() || posting) return
    setPosting(true)
    try {
      const { data } = await postComment(task.id, { content: commentText.trim() })
      setComments(prev => [...prev, data])
      setCommentText('')
    } catch {
      showToast('Failed to post comment', 'fa-times-circle')
    } finally {
      setPosting(false)
    }
  }

  /* ── File upload ──────────────────────────────────────── */
  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || uploading) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await uploadFile(task.id, fd)
      setAttachments(prev => [...prev, data])
      showToast(`Attached: ${file.name}`, 'fa-paperclip')
    } catch {
      showToast('Upload failed', 'fa-times-circle')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  /* ── Delete attachment ────────────────────────────────── */
  const handleDeleteAttach = async (id) => {
    await deleteAttachment(id).catch(() => {})
    setAttachments(prev => prev.filter(a => a.id !== id))
    showToast('Attachment removed', 'fa-trash')
  }

  /* ── Delete task ──────────────────────────────────────── */
  const handleDeleteTask = async () => {
    if (!confirm(`Delete task "${task.title}"? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await deleteTask(task.id)
      showToast('Task deleted', 'fa-trash')
      onDeleted?.()
      onClose()
    } catch {
      showToast('Delete failed', 'fa-times-circle')
    } finally {
      setDeleting(false)
    }
  }

  /* ── Save edited task ─────────────────────────────────── */
  const handleSaveEdit = async () => {
    if (!editForm.title.trim()) return showToast('Title is required', 'fa-exclamation-circle')
    setSaving(true)
    try {
      const labels  = editForm.labels.split(',').map(s => s.trim()).filter(Boolean)
      const payload = {
        title:          editForm.title.trim(),
        description:    editForm.description.trim(),
        board_id:       editForm.board_id,
        priority:       editForm.priority,
        labels,
        assigned_to_id: editForm.assigned_to_id || null,
      }
      if (editForm.due_date) {
        payload.due_date = editForm.due_date
      } else {
        payload.due_date = null
      }
      const { data } = await updateTask(task.id, payload)
      showToast('Task updated!', 'fa-check')
      onUpdated?.(data)
      setEditing(false)
    } catch (err) {
      const d = err.response?.data
      showToast(d?.title?.[0] || d?.detail || 'Update failed', 'fa-times-circle')
    } finally {
      setSaving(false)
    }
  }

  const labels = Array.isArray(task.labels) ? task.labels : []

  /* ────────────────────────────────────────────────────── */
  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass">

        {/* Header */}
        <div className="modal-header">
          <h3 className="modal-title" style={{ fontSize: editing ? '1.1rem' : '1.3rem' }}>
            {editing ? 'Edit Task' : task.title}
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {!editing && (
              <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
                <i className="fas fa-edit"></i>Edit
              </button>
            )}
            <button className="btn btn-danger btn-sm" onClick={handleDeleteTask} disabled={deleting}>
              {deleting ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-trash"></i>}
            </button>
            <button className="close-modal" onClick={onClose}>&times;</button>
          </div>
        </div>

        <div className="modal-body">

          {/* ── EDIT FORM ── */}
          {editing ? (
            <div>
              <div className="form-group">
                <label>Title *</label>
                <input className="form-control" value={editForm.title} onChange={setField('title')} autoFocus />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-control" rows={4} value={editForm.description} onChange={setField('description')} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Column</label>
                  <select className="form-control" value={editForm.board_id} onChange={setField('board_id')}>
                    {boards.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select className="form-control" value={editForm.priority} onChange={setField('priority')}>
                    {['low','medium','high','critical'].map(p => (
                      <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Assign To</label>
                  <select className="form-control" value={editForm.assigned_to_id} onChange={setField('assigned_to_id')}>
                    <option value="">— Unassigned —</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.username}{u.first_name ? ` (${u.first_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Due Date &amp; Time</label>
                  <input className="form-control" type="datetime-local" value={editForm.due_date} onChange={setField('due_date')} />
                </div>
              </div>
              <div className="form-group">
                <label>Labels <span style={{ color: 'var(--light-gray)', fontWeight: 400 }}>(comma separated)</span></label>
                <input className="form-control" value={editForm.labels} onChange={setField('labels')} placeholder="design, bug, feature" />
              </div>

              {/* Note about email notification */}
              {editForm.assigned_to_id && editForm.assigned_to_id !== (task.assigned_to?.id || '') && (
                <div style={{ background: 'rgba(41,98,255,0.1)', border: '1px solid rgba(41,98,255,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: '0.87rem', color: '#93c5fd' }}>
                  <i className="fas fa-envelope" style={{ marginRight: 7 }}></i>
                  The assigned user will receive an email notification.
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>
                  {saving ? <><i className="fas fa-spinner fa-spin"></i>Saving…</> : <><i className="fas fa-save"></i>Save Changes</>}
                </button>
                <button className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>

          ) : (
            /* ── DETAIL VIEW ── */
            <div className="task-detail-content">

              {/* Left: info + comments */}
              <div>
                {/* Info grid */}
                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: 16, marginBottom: 16 }}>
                  {[
                    { label: 'Status',   content: <span style={{ background: 'var(--gray)', padding: '3px 12px', borderRadius: 20, fontSize: '0.85rem' }}>{task.board_name}</span> },
                    { label: 'Priority', content: <span className={`task-priority priority-${task.priority}`}>{task.priority}</span> },
                    {
                      label: 'Assigned To',
                      content: task.assigned_to ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="assignee-avatar" style={{ width: 26, height: 26, fontSize: '0.75rem' }}>
                            {task.assigned_to.username.charAt(0).toUpperCase()}
                          </span>
                          <span>{task.assigned_to.username}</span>
                          {task.assigned_to.email && (
                            <span style={{ color: 'var(--light-gray)', fontSize: '0.82rem' }}>({task.assigned_to.email})</span>
                          )}
                        </span>
                      ) : <span style={{ color: 'var(--light-gray)' }}>Unassigned</span>
                    },
                    {
                      label: 'Due Date',
                      content: task.due_date ? (
                        <span style={{ color: (new Date(task.due_date) < new Date() && task.board_name !== 'Done') ? 'var(--danger)' : undefined }}>
                          {new Date(task.due_date).toLocaleString()}
                          {new Date(task.due_date) < new Date() && task.board_name !== 'Done' && (
                            <span style={{ marginLeft: 6, fontSize: '0.82rem', color: 'var(--danger)' }}>
                              <i className="fas fa-exclamation-triangle"></i> Overdue
                            </span>
                          )}
                        </span>
                      ) : <span style={{ color: 'var(--light-gray)' }}>No due date</span>
                    },
                  ].map(({ label, content }) => (
                    <div key={label} className="task-info-item">
                      <span className="info-label">{label}</span>
                      <span className="info-value">{content}</span>
                    </div>
                  ))}

                  {labels.length > 0 && (
                    <div className="task-info-item">
                      <span className="info-label">Labels</span>
                      <div className="info-value task-labels">
                        {labels.map((l, i) => <span key={i} className="label-chip">{l}</span>)}
                      </div>
                    </div>
                  )}

                  <div className="task-info-item" style={{ alignItems: 'flex-start' }}>
                    <span className="info-label">Description</span>
                    <span className="info-value" style={{ color: task.description ? 'var(--light)' : 'var(--light-gray)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                      {task.description || 'No description provided.'}
                    </span>
                  </div>
                </div>

                {/* Comments */}
                <div className="comments-section">
                  <h4 className="comments-title">
                    <i className="fas fa-comments"></i>
                    Comments ({comments.length})
                  </h4>

                  <div className="comment-list">
                    {comments.length === 0 ? (
                      <p style={{ color: 'var(--light-gray)', fontSize: '0.87rem', textAlign: 'center', padding: '18px 0' }}>
                        No comments yet. Be the first to comment!
                      </p>
                    ) : (
                      comments.map(c => (
                        <div key={c.id} className="comment">
                          <div className="comment-header">
                            <div className="comment-user">
                              <div className="comment-avatar">
                                {c.user?.username?.charAt(0).toUpperCase()}
                              </div>
                              <strong>{c.user?.username}</strong>
                            </div>
                            <div className="comment-time">{fmt(c.created_at)}</div>
                          </div>
                          <p className="comment-text">{renderMentions(c.content)}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="comment-input">
                    <input
                      placeholder="Add a comment… use @username to mention"
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handlePostComment()}
                      disabled={posting}
                    />
                    <button className="btn btn-primary btn-sm" onClick={handlePostComment} disabled={posting}>
                      {posting ? <i className="fas fa-spinner fa-spin"></i> : 'Post'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: activity + attachments */}
              <div>
                {/* Activity log */}
                <div className="sidebar-panel">
                  <h4><i className="fas fa-stream"></i> Activity</h4>
                  {activity.length === 0 ? (
                    <p style={{ color: 'var(--light-gray)', fontSize: '0.84rem' }}>No activity yet.</p>
                  ) : (
                    activity.slice(0, 8).map(a => (
                      <div key={a.id} className="activity-item">
                        <span style={{ color: 'var(--secondary)' }}>{a.user?.username}</span> {a.action}
                        <div className="activity-time">{fmt(a.created_at)}</div>
                      </div>
                    ))
                  )}
                </div>

                {/* Attachments */}
                <div className="sidebar-panel">
                  <h4><i className="fas fa-paperclip"></i> Attachments ({attachments.length})</h4>

                  {attachments.length === 0 ? (
                    <p style={{ color: 'var(--light-gray)', fontSize: '0.84rem', marginBottom: 10 }}>
                      No files attached.
                    </p>
                  ) : (
                    attachments.map(a => {
                      const icon = fileIcon(a.file_name)
                      return (
                        <div key={a.id} className="attach-item">
                          <i className={`fas ${icon.cls}`} style={{ fontSize: '1.3rem', color: icon.color, flexShrink: 0 }}></i>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500, fontSize: '0.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {a.file_url
                                ? <a href={a.file_url} target="_blank" rel="noreferrer" style={{ color: 'var(--light)', textDecoration: 'none' }}>{a.file_name}</a>
                                : a.file_name
                              }
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--light-gray)' }}>
                              {a.user?.username} · {fmt(a.uploaded_at)}
                              {a.file_size ? ` · ${(a.file_size / 1024).toFixed(1)}KB` : ''}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteAttach(a.id)}
                            style={{ background: 'none', border: 'none', color: 'var(--light-gray)', cursor: 'pointer', padding: '2px 5px' }}
                            title="Remove"
                          >
                            <i className="fas fa-times"></i>
                          </button>
                        </div>
                      )
                    })
                  )}

                  <label className="btn btn-outline btn-sm"
                    style={{ cursor: uploading ? 'wait' : 'pointer', width: '100%', justifyContent: 'center', marginTop: 10 }}>
                    {uploading
                      ? <><i className="fas fa-spinner fa-spin"></i>Uploading…</>
                      : <><i className="fas fa-upload"></i>Attach File</>
                    }
                    <input type="file" hidden onChange={handleFileUpload} disabled={uploading} />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
