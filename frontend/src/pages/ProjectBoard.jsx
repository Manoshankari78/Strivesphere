import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import { getProject, getBoards, createTask, updateTask, getUsers } from '../services/api'
import { useToast } from '../context/ToastContext'
import TaskModal from '../components/TaskModal'
import AIChatbot from '../components/AIChatbot'

/* ─── Helper ─────────────────────────────────────────────── */
function priorityColor(p) {
  return { low: '#10b981', medium: '#f59e0b', high: '#ef4444', critical: '#ff5252' }[p] || '#888'
}

/* ─── Create Task Modal ──────────────────────────────────── */
function CreateTaskModal({ boards, users, defaultBoardId, onClose, onCreate }) {
  const [form, setForm] = useState({
    title: '', description: '',
    board_id: defaultBoardId || boards[0]?.id || '',
    priority: 'medium', assigned_to_id: '', due_date: '', labels: '',
  })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const { showToast }         = useToast()

  const set = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return setError('Title is required.')
    setLoading(true)
    setError('')
    try {
      const labels  = form.labels.split(',').map(s => s.trim()).filter(Boolean)
      const payload = {
        title:          form.title.trim(),
        description:    form.description.trim(),
        board_id:       form.board_id,
        priority:       form.priority,
        labels,
        assigned_to_id: form.assigned_to_id || null,
      }
      if (form.due_date) payload.due_date = form.due_date
      const { data } = await createTask(payload)
      onCreate(data)
      onClose()
    } catch (err) {
      const d = err.response?.data
      setError(d?.title?.[0] || d?.board_id?.[0] || d?.detail || 'Failed to create task.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal open" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content glass" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <h3 className="modal-title"><i className="fas fa-plus-circle"></i> Add Task</h3>
          <button className="close-modal" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-message"><i className="fas fa-exclamation-circle"></i> {error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Title <span style={{ color: 'var(--danger)' }}>*</span></label>
              <input className="form-control" placeholder="Task title" value={form.title} onChange={set('title')} autoFocus />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea className="form-control" placeholder="Task details…" rows={3} value={form.description} onChange={set('description')} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Column</label>
                <select className="form-control" value={form.board_id} onChange={set('board_id')}>
                  {boards.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select className="form-control" value={form.priority} onChange={set('priority')}>
                  {['low','medium','high','critical'].map(p => (
                    <option key={p} value={p} style={{ color: priorityColor(p) }}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Assign To</label>
                <select className="form-control" value={form.assigned_to_id} onChange={set('assigned_to_id')}>
                  <option value="">— Unassigned —</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.username}{u.first_name ? ` (${u.first_name} ${u.last_name})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Due Date &amp; Time</label>
                <input className="form-control" type="datetime-local" value={form.due_date} onChange={set('due_date')} />
              </div>
            </div>
            <div className="form-group">
              <label>Labels <span style={{ color: 'var(--light-gray)', fontWeight: 400 }}>(comma separated)</span></label>
              <input className="form-control" placeholder="design, bug, frontend" value={form.labels} onChange={set('labels')} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading
                ? <><i className="fas fa-spinner fa-spin"></i>Creating…</>
                : <><i className="fas fa-plus"></i>Create Task</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ─── Single Task Card ───────────────────────────────────── */
function TaskCard({ task, boardName, index, onClick }) {
  const labels = Array.isArray(task.labels) ? task.labels : []
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && boardName !== 'Done'

  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided, snapshot) => (
        <div
          className="task-card glass"
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={onClick}
          style={{
            ...provided.draggableProps.style,
            opacity: snapshot.isDragging ? 0.88 : 1,
          }}
        >
          {/* Header: title + priority badge */}
          <div className="task-header">
            <h4 className="task-title">{task.title}</h4>
            <span className={`task-priority priority-${task.priority}`}>{task.priority}</span>
          </div>

          {/* Description snippet */}
          {task.description && (
            <p className="task-description">{task.description}</p>
          )}

          {/* Labels */}
          {labels.length > 0 && (
            <div className="task-labels">
              {labels.map((l, i) => <span key={i} className="label-chip">{l}</span>)}
            </div>
          )}

          {/* Footer: assignee + metadata */}
          <div className="task-footer">
            <div className="assignee">
              {task.assigned_to ? (
                <>
                  <div className="assignee-avatar" title={task.assigned_to.username}>
                    {task.assigned_to.username.charAt(0).toUpperCase()}
                  </div>
                  <span>{task.assigned_to.username}</span>
                </>
              ) : (
                <span style={{ color: 'var(--light-gray)', fontSize: '0.8rem' }}>Unassigned</span>
              )}
            </div>
            <div className="task-actions">
              {task.due_date && (
                <span style={{ color: isOverdue ? 'var(--danger)' : 'var(--light-gray)' }} title={isOverdue ? 'Overdue!' : 'Due date'}>
                  <i className={`fas fa-calendar${isOverdue ? '-times' : ''}`}></i>
                  {new Date(task.due_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                </span>
              )}
              {task.comment_count > 0 && (
                <span title="Comments"><i className="fas fa-comment"></i>{task.comment_count}</span>
              )}
              {task.attachment_count > 0 && (
                <span title="Attachments"><i className="fas fa-paperclip"></i>{task.attachment_count}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  )
}

/* ─── Kanban Board ───────────────────────────────────────── */
function KanbanView({ boards, onTaskClick, onAddTask, onDragEnd }) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="board-columns">
        {boards.map(board => (
          <Droppable key={board.id} droppableId={String(board.id)}>
            {(provided, snapshot) => (
              <div
                className="column glass"
                ref={provided.innerRef}
                {...provided.droppableProps}
                style={{
                  background: snapshot.isDraggingOver
                    ? 'rgba(41,98,255,0.09)'
                    : undefined,
                  transition: 'background 0.25s',
                }}
              >
                {/* Column header with color-coded dot */}
                <div className="column-header">
                  <h3 className="column-title">
                    <span style={{
                      display: 'inline-block', width: 10, height: 10, borderRadius: '50%',
                      marginRight: 8,
                      background: {
                        'To Do': 'var(--light-gray)',
                        'In Progress': 'var(--primary)',
                        'Review': 'var(--warning)',
                        'Done': 'var(--success)',
                      }[board.name] || 'var(--secondary)',
                    }} />
                    {board.name}
                  </h3>
                  <span className="task-count">{(board.tasks || []).length}</span>
                </div>

                {/* Tasks */}
                <div className="tasks">
                  {(board.tasks || []).length === 0 && !snapshot.isDraggingOver && (
                    <div style={{
                      textAlign: 'center', padding: '24px 12px',
                      color: 'var(--light-gray)', fontSize: '0.83rem',
                      border: '2px dashed var(--glass-border)', borderRadius: 10,
                    }}>
                      Drop tasks here
                    </div>
                  )}
                  {(board.tasks || []).map((task, index) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      boardName={board.name}
                      index={index}
                      onClick={() => onTaskClick(task, board)}
                    />
                  ))}
                  {provided.placeholder}
                </div>

                {/* Add task button */}
                <button className="add-task-btn" onClick={() => onAddTask(board.id)}>
                  <i className="fas fa-plus"></i> Add task
                </button>
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  )
}

/* ─── List View ──────────────────────────────────────────── */
function ListView({ boards, onTaskClick }) {
  const allTasks = boards.flatMap(b =>
    (b.tasks || []).map(t => ({ ...t, board_name: b.name }))
  )
  if (!allTasks.length) {
    return (
      <div style={{ textAlign: 'center', padding: '60px', color: 'var(--light-gray)' }}>
        <i className="fas fa-tasks" style={{ fontSize: '2rem', display: 'block', marginBottom: 12 }}></i>
        No tasks found.
      </div>
    )
  }
  return (
    <div className="glass" style={{ overflow: 'hidden' }}>
      <table className="list-table">
        <thead>
          <tr>
            {['Task', 'Priority', 'Column', 'Assigned To', 'Due Date', 'Labels'].map(h => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {allTasks.map(t => {
            const labels = Array.isArray(t.labels) ? t.labels : []
            const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.board_name !== 'Done'
            return (
              <tr key={t.id} onClick={() => onTaskClick(t, { name: t.board_name, id: t.board_id })}>
                <td style={{ fontWeight: 600 }}>{t.title}</td>
                <td><span className={`task-priority priority-${t.priority}`}>{t.priority}</span></td>
                <td>{t.board_name}</td>
                <td>{t.assigned_to?.username || <span style={{ color: 'var(--light-gray)' }}>—</span>}</td>
                <td style={{ color: isOverdue ? 'var(--danger)' : undefined }}>
                  {t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}
                  {isOverdue && <i className="fas fa-exclamation-triangle" style={{ marginLeft: 5 }}></i>}
                </td>
                <td>{labels.slice(0, 3).map((l, i) => <span key={i} className="label-chip" style={{ marginRight: 3 }}>{l}</span>)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/* ─── Calendar View ──────────────────────────────────────── */
function CalendarView({ boards, onTaskClick }) {
  const today       = new Date()
  const year        = today.getFullYear()
  const month       = today.getMonth()
  const firstDay    = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthName   = today.toLocaleDateString('en', { month: 'long', year: 'numeric' })
  const allTasks    = boards.flatMap(b => (b.tasks || []).map(t => ({ ...t, board_name: b.name })))

  const tasksOnDay = (day) =>
    allTasks.filter(t => {
      if (!t.due_date) return false
      const d = new Date(t.due_date)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day
    })

  return (
    <div>
      <h3 style={{ textAlign: 'center', marginBottom: 16, color: 'var(--secondary)', fontWeight: 600 }}>{monthName}</h3>
      <div className="calendar-day-names">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d} className="cal-day-name">{d}</div>
        ))}
      </div>
      <div className="calendar-grid">
        {Array.from({ length: firstDay }, (_, i) => (
          <div key={`e${i}`} className="cal-cell empty"></div>
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day     = i + 1
          const isToday = day === today.getDate()
          const dTasks  = tasksOnDay(day)
          return (
            <div key={day} className={`cal-cell ${isToday ? 'today' : ''}`}>
              <div className="cal-day-num"
                style={{ color: isToday ? 'var(--primary)' : undefined, fontWeight: isToday ? 700 : 600 }}>
                {day}
              </div>
              {dTasks.slice(0, 3).map(t => (
                <div key={t.id}
                  className={`cal-task priority-${t.priority}`}
                  onClick={() => onTaskClick(t, { name: t.board_name })}
                  title={t.title}
                  style={{ background: priorityColor(t.priority) + '33', color: priorityColor(t.priority), border: `1px solid ${priorityColor(t.priority)}55` }}
                >
                  {t.title.length > 16 ? t.title.slice(0, 16) + '…' : t.title}
                </div>
              ))}
              {dTasks.length > 3 && (
                <div style={{ fontSize: '0.68rem', color: 'var(--light-gray)', marginTop: 2 }}>
                  +{dTasks.length - 3} more
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Main ProjectBoard Page ─────────────────────────────── */
export default function ProjectBoard() {
  const { id }        = useParams()
  const navigate      = useNavigate()
  const { showToast } = useToast()

  const [project, setProject]   = useState(null)
  const [boards, setBoards]     = useState([])   // source of truth for all tasks
  const [users, setUsers]       = useState([])
  const [view, setView]         = useState('kanban')
  const [search, setSearch]     = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [selectedTask, setSelectedTask]     = useState(null)
  const [showCreate, setShowCreate]         = useState(false)
  const [createBoardId, setCreateBoardId]   = useState(null)
  const [loading, setLoading]               = useState(true)

  // ── Load all data ──────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const [projRes, boardRes, usersRes] = await Promise.all([
        getProject(id),
        getBoards(id),    // returns boards with nested tasks[]
        getUsers(),
      ])
      setProject(projRes.data)
      setBoards(boardRes.data)
      setUsers(usersRes.data)
    } catch (err) {
      showToast('Failed to load project data', 'fa-times-circle')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { loadData() }, [loadData])

  // ── Client-side filter (search + priority) ─────────────
  const filteredBoards = boards.map(b => ({
    ...b,
    tasks: (b.tasks || []).filter(t => {
      const matchSearch   = !search || t.title.toLowerCase().includes(search.toLowerCase())
      const matchPriority = !filterPriority || t.priority === filterPriority
      return matchSearch && matchPriority
    }),
  }))

  // ── Drag & Drop ────────────────────────────────────────
  const onDragEnd = async ({ draggableId, destination, source }) => {
    if (!destination) return
    const destBoardId = destination.droppableId
    const srcBoardId  = source.droppableId
    if (destBoardId === srcBoardId && destination.index === source.index) return

    // Find the task and boards
    const srcBoard  = boards.find(b => String(b.id) === srcBoardId)
    const destBoard = boards.find(b => String(b.id) === destBoardId)
    if (!srcBoard || !destBoard) return

    const movingTask = (srcBoard.tasks || []).find(t => String(t.id) === draggableId)
    if (!movingTask) return

    // Optimistic local update
    setBoards(prev => prev.map(b => {
      if (String(b.id) === srcBoardId) {
        return { ...b, tasks: (b.tasks || []).filter(t => String(t.id) !== draggableId) }
      }
      if (String(b.id) === destBoardId) {
        const updated = { ...movingTask, board_id: destBoardId, board_name: destBoard.name }
        const newTasks = [...(b.tasks || [])]
        newTasks.splice(destination.index, 0, updated)
        return { ...b, tasks: newTasks }
      }
      return b
    }))

    try {
      await updateTask(draggableId, { board_id: destBoardId })
      showToast(`Moved to "${destBoard.name}"`, 'fa-arrows-alt')
    } catch {
      showToast('Failed to move task — refreshing', 'fa-times-circle')
      loadData()  // revert by reloading
    }
  }

  // ── Task created ───────────────────────────────────────
  const handleTaskCreated = (task) => {
    setBoards(prev => prev.map(b =>
      String(b.id) === String(task.board_id)
        ? { ...b, tasks: [...(b.tasks || []), task] }
        : b
    ))
    showToast(`Task "${task.title}" created!`, 'fa-check')
  }

  // ── Task updated ───────────────────────────────────────
  const handleTaskUpdated = (updated) => {
    setBoards(prev => {
      // Remove from all boards, then add to correct board
      const removed = prev.map(b => ({
        ...b,
        tasks: (b.tasks || []).filter(t => t.id !== updated.id),
      }))
      return removed.map(b =>
        String(b.id) === String(updated.board_id)
          ? { ...b, tasks: [...b.tasks, updated] }
          : b
      )
    })
    setSelectedTask(updated)
  }

  // ── Task deleted ───────────────────────────────────────
  const handleTaskDeleted = () => {
    if (!selectedTask) return
    setBoards(prev => prev.map(b => ({
      ...b,
      tasks: (b.tasks || []).filter(t => t.id !== selectedTask.id),
    })))
    setSelectedTask(null)
  }

  // ── Open task modal ────────────────────────────────────
  const openTask = (task, board) => {
    setSelectedTask({
      ...task,
      board_name: board?.name || task.board_name,
      project_id: id,
    })
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p style={{ color: 'var(--light-gray)', marginTop: 14 }}>Loading project…</p>
      </div>
    )
  }

  if (!project) {
    return (
      <div style={{ textAlign: 'center', padding: '60px', color: 'var(--light-gray)' }}>
        <i className="fas fa-exclamation-triangle" style={{ fontSize: '2rem', color: 'var(--danger)', display: 'block', marginBottom: 12 }}></i>
        Project not found or you don't have access.
        <br /><br />
        <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
      </div>
    )
  }

  const totalTasks = boards.reduce((sum, b) => sum + (b.tasks || []).length, 0)

  return (
    <div className="board-page">
      <div className="container">

        {/* Back button */}
        <button className="board-back" onClick={() => navigate('/dashboard')}>
          <i className="fas fa-arrow-left"></i> Back to Projects
        </button>

        {/* Project title bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>{project.name}</h2>
            {project.description && (
              <p style={{ color: 'var(--light-gray)', marginTop: 4, fontSize: '0.92rem' }}>{project.description}</p>
            )}
            <p style={{ color: 'var(--light-gray)', marginTop: 6, fontSize: '0.82rem' }}>
              <i className="fas fa-tasks" style={{ marginRight: 5, color: 'var(--primary)' }}></i>
              {totalTasks} task{totalTasks !== 1 ? 's' : ''} &nbsp;·&nbsp;
              <span className={`project-status status-${project.status}`}>{project.status}</span>
              {project.end_date && <> &nbsp;·&nbsp; Due {project.end_date}</>}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-outline btn-sm" onClick={() => navigate(`/project/${id}/analytics`)}>
              <i className="fas fa-chart-bar"></i>Analytics
            </button>
            <button className="btn btn-primary btn-sm"
              onClick={() => { setCreateBoardId(boards[0]?.id); setShowCreate(true) }}>
              <i className="fas fa-plus"></i>Add Task
            </button>
          </div>
        </div>

        {/* Controls bar */}
        <div className="board-controls">
          <div className="view-toggle">
            {[
              { key: 'kanban',   icon: 'fa-columns',      label: 'Kanban'   },
              { key: 'list',     icon: 'fa-list',         label: 'List'     },
              { key: 'calendar', icon: 'fa-calendar-alt', label: 'Calendar' },
            ].map(v => (
              <button key={v.key} className={`view-btn ${view === v.key ? 'active' : ''}`}
                onClick={() => setView(v.key)}>
                <i className={`fas ${v.icon}`}></i> {v.label}
              </button>
            ))}
          </div>
          <input className="search-input" placeholder="Search tasks…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-select" value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}>
            <option value="">All Priorities</option>
            {['critical','high','medium','low'].map(p => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <button className="btn btn-outline btn-sm" onClick={loadData} title="Refresh">
            <i className="fas fa-sync-alt"></i>
          </button>
        </div>

        {/* View */}
        {boards.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--light-gray)' }}>
            <i className="fas fa-columns" style={{ fontSize: '2rem', display: 'block', marginBottom: 12 }}></i>
            No boards found for this project.
          </div>
        ) : (
          <>
            {view === 'kanban'   && <KanbanView   boards={filteredBoards} onTaskClick={openTask} onAddTask={bId => { setCreateBoardId(bId); setShowCreate(true) }} onDragEnd={onDragEnd} />}
            {view === 'list'     && <ListView     boards={filteredBoards} onTaskClick={openTask} />}
            {view === 'calendar' && <CalendarView boards={filteredBoards} onTaskClick={openTask} />}
          </>
        )}

      </div>

      {/* Create task modal */}
      {showCreate && (
        <CreateTaskModal
          boards={boards}
          users={users}
          defaultBoardId={createBoardId}
          onClose={() => setShowCreate(false)}
          onCreate={handleTaskCreated}
        />
      )}

      {/* Task detail modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          boards={boards}
          users={users}
          onClose={() => setSelectedTask(null)}
          onDeleted={handleTaskDeleted}
          onUpdated={handleTaskUpdated}
        />
      )}

      {/* AI Chatbot */}
      <AIChatbot projectId={id} />
    </div>
  )
}
