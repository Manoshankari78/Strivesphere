import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getAnalytics, getProject, getProjects } from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
  LineChart, Line, CartesianGrid,
  RadialBarChart, RadialBar,
} from 'recharts'

/* ── Colour palettes ───────────────────────────────────────── */
const PRIORITY_COLORS = { critical:'#ff5252', high:'#ef4444', medium:'#f59e0b', low:'#10b981' }
const BOARD_COLORS    = ['#a0aec0', '#2962ff', '#f59e0b', '#10b981']
const CHART_TOOLTIP   = {
  contentStyle: { background:'#121826', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, color:'#f5f8fa', fontSize:12 }
}
const TICK_STYLE = { fill:'var(--light-gray)', fontSize:11 }

/* ── Reusable card wrapper ─────────────────────────────────── */
function Card({ title, icon, children, span = 1, minH = 0 }) {
  return (
    <div className="stat-card glass"
      style={{ gridColumn: `span ${span}`, minHeight: minH || undefined }}>
      <h3 style={{ display:'flex', alignItems:'center', gap:8, marginBottom:16 }}>
        {icon && <i className={`fas ${icon}`} style={{ color:'var(--primary)' }}></i>}
        {title}
      </h3>
      {children}
    </div>
  )
}

/* ── Stat number block ─────────────────────────────────────── */
function StatNum({ value, label, color = 'var(--primary)', icon }) {
  return (
    <div style={{ textAlign:'center', padding:'14px 10px', background:'rgba(255,255,255,0.04)', borderRadius:10 }}>
      {icon && <i className={`fas ${icon}`} style={{ color, fontSize:'1.4rem', display:'block', marginBottom:6 }}></i>}
      <div style={{ fontSize:'2.2rem', fontWeight:700, color, lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:'0.78rem', color:'var(--light-gray)', marginTop:5 }}>{label}</div>
    </div>
  )
}

/* ── Progress bar row ──────────────────────────────────────── */
function ProgressRow({ label, value, total, color = 'var(--primary)' }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div style={{ marginBottom:12 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, fontSize:'0.86rem' }}>
        <span>{label}</span>
        <span style={{ color:'var(--light-gray)' }}>{value} <span style={{ fontSize:'0.76rem' }}>({pct}%)</span></span>
      </div>
      <div className="progress-bar" style={{ height:7 }}>
        <div className="progress" style={{ width:`${pct}%`, background:color }}></div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════
   GLOBAL ANALYTICS — shown when no project id in URL
════════════════════════════════════════════════════════════ */
function GlobalAnalytics() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    getProjects()
      .then(r => setProjects(r.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>

  if (projects.length === 0) return (
    <div className="analytics-page">
      <div className="container" style={{ textAlign:'center', padding:'80px 20px' }}>
        <i className="fas fa-chart-pie" style={{ fontSize:'3rem', color:'var(--light-gray)', display:'block', marginBottom:16, opacity:0.4 }}></i>
        <p style={{ color:'var(--light-gray)' }}>No projects yet. Create a project to see analytics.</p>
        <button className="btn btn-primary" style={{ marginTop:20 }} onClick={() => navigate('/dashboard')}>
          <i className="fas fa-arrow-left"></i> Go to Dashboard
        </button>
      </div>
    </div>
  )

  /* ── Aggregate across all projects ── */
  const totalProjects = projects.length
  const active    = projects.filter(p => p.status === 'active').length
  const completed = projects.filter(p => p.status === 'completed').length
  const archived  = projects.filter(p => p.status === 'archived').length
  const totalTasks = projects.reduce((s, p) => s + (p.task_stats?.total || 0), 0)
  const doneTasks  = projects.reduce((s, p) => s + (p.task_stats?.done  || 0), 0)
  const avgProgress = totalProjects > 0
    ? Math.round(projects.reduce((s, p) => s + (p.progress || 0), 0) / totalProjects)
    : 0
  const overdue = projects.filter(p => p.end_date && new Date(p.end_date) < new Date() && p.status !== 'completed').length

  /* chart data */
  const statusData = [
    { name:'Active',    value:active,    fill:'#10b981' },
    { name:'Completed', value:completed, fill:'#2962ff' },
    { name:'Archived',  value:archived,  fill:'#a0aec0' },
  ].filter(d => d.value > 0)

  const progressData = [...projects]
    .sort((a, b) => (b.progress || 0) - (a.progress || 0))
    .slice(0, 10)
    .map(p => ({ name: p.name.length > 16 ? p.name.slice(0,16)+'…' : p.name, progress: p.progress || 0, total: p.task_stats?.total || 0, done: p.task_stats?.done || 0 }))

  return (
    <div className="analytics-page">
      <div className="container">
        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:28, flexWrap:'wrap', gap:12 }}>
          <div>
            <h2 style={{ fontSize:'1.75rem', fontWeight:700 }}>Global Analytics</h2>
            <p style={{ color:'var(--light-gray)', marginTop:4, fontSize:'0.9rem' }}>
              Overview across all {totalProjects} project{totalProjects !== 1 ? 's' : ''}
            </p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/dashboard')}>
            <i className="fas fa-arrow-left"></i> Dashboard
          </button>
        </div>

        <div className="analytics-grid" style={{ gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))' }}>

          {/* Summary stats */}
          <Card title="Overview" icon="fa-globe" span={2}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:12 }}>
              <StatNum value={totalProjects} label="Total Projects" color="var(--primary)"   icon="fa-folder" />
              <StatNum value={active}        label="Active"         color="var(--success)"   icon="fa-play-circle" />
              <StatNum value={completed}     label="Completed"      color="#93c5fd"           icon="fa-check-double" />
              <StatNum value={totalTasks}    label="Total Tasks"    color="var(--warning)"   icon="fa-tasks" />
              <StatNum value={doneTasks}     label="Done"           color="var(--success)"   icon="fa-check-circle" />
              <StatNum value={overdue}       label="Overdue"        color="var(--danger)"    icon="fa-exclamation-triangle" />
            </div>
            <div style={{ marginTop:18 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:7, fontSize:'0.87rem' }}>
                <span>Overall Completion</span>
                <strong style={{ color:'var(--primary)' }}>{avgProgress}% avg</strong>
              </div>
              <div className="progress-bar" style={{ height:10 }}>
                <div className="progress" style={{ width:`${avgProgress}%` }}></div>
              </div>
            </div>
          </Card>

          {/* Project status pie */}
          <Card title="Project Status" icon="fa-chart-pie">
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={75} dataKey="value" paddingAngle={3}>
                    {statusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip {...CHART_TOOLTIP} />
                  <Legend formatter={v => <span style={{ color:'var(--light-gray)', fontSize:'0.82rem' }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p style={{ color:'var(--light-gray)', fontSize:'0.87rem' }}>No data.</p>}
          </Card>

          {/* Project progress bar chart */}
          <Card title="Projects by Progress" icon="fa-chart-bar" span={2} minH={240}>
            {progressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={progressData} margin={{ top:5, right:10, left:-20, bottom:40 }}>
                  <XAxis dataKey="name" tick={{ ...TICK_STYLE, angle:-30, textAnchor:'end' }} interval={0} />
                  <YAxis domain={[0,100]} tick={TICK_STYLE} unit="%" />
                  <Tooltip {...CHART_TOOLTIP} formatter={v => [`${v}%`, 'Progress']} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <Bar dataKey="progress" radius={[4,4,0,0]} name="Progress">
                    {progressData.map((d, i) => (
                      <Cell key={i} fill={d.progress >= 75 ? '#10b981' : d.progress >= 40 ? '#f59e0b' : '#2962ff'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p style={{ color:'var(--light-gray)', fontSize:'0.87rem' }}>No data.</p>}
          </Card>

          {/* Individual project list with progress */}
          <Card title="All Projects" icon="fa-list" span={2}>
            <div style={{ display:'grid', gap:8 }}>
              {[...projects]
                .sort((a, b) => (b.progress || 0) - (a.progress || 0))
                .map(p => {
                  const { total = 0, done = 0 } = p.task_stats || {}
                  const pct = p.progress || 0
                  const isOverdue = p.end_date && new Date(p.end_date) < new Date() && p.status !== 'completed'
                  return (
                    <div key={p.id}
                      onClick={() => navigate(`/project/${p.id}/analytics`)}
                      style={{
                        display:'flex', alignItems:'center', gap:14,
                        padding:'12px 14px', borderRadius:10,
                        background:'rgba(255,255,255,0.04)',
                        border:'1px solid var(--glass-border)',
                        cursor:'pointer', transition:'background 0.2s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(41,98,255,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.04)'}
                    >
                      {/* Status dot */}
                      <div style={{
                        width:10, height:10, borderRadius:'50%', flexShrink:0,
                        background: p.status === 'completed' ? '#10b981' : p.status === 'archived' ? '#a0aec0' : '#2962ff',
                      }} />
                      {/* Name */}
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:600, fontSize:'0.92rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {p.name}
                          {isOverdue && <span style={{ color:'var(--danger)', fontSize:'0.75rem', marginLeft:8 }}><i className="fas fa-clock"></i> Overdue</span>}
                        </div>
                        <div style={{ fontSize:'0.76rem', color:'var(--light-gray)', marginTop:2 }}>
                          {done}/{total} tasks &nbsp;·&nbsp; {p.created_by?.username}
                          {p.end_date && <> &nbsp;·&nbsp; Due {p.end_date}</>}
                        </div>
                      </div>
                      {/* Progress */}
                      <div style={{ width:120, flexShrink:0 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.76rem', marginBottom:4 }}>
                          <span style={{ color:'var(--light-gray)' }}>Progress</span>
                          <span style={{ color:'var(--primary)', fontWeight:700 }}>{pct}%</span>
                        </div>
                        <div className="progress-bar" style={{ height:6, margin:0 }}>
                          <div className="progress" style={{ width:`${pct}%`, background: pct === 100 ? '#10b981' : 'var(--primary)' }}></div>
                        </div>
                      </div>
                      <i className="fas fa-chevron-right" style={{ color:'var(--light-gray)', fontSize:'0.8rem' }}></i>
                    </div>
                  )
                })}
            </div>
          </Card>

        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════
   PER-PROJECT ANALYTICS — shown when :id param present
════════════════════════════════════════════════════════════ */
function ProjectAnalytics({ id }) {
  const navigate = useNavigate()
  const [project,   setProject]   = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([getProject(id), getAnalytics(id)])
      .then(([pRes, aRes]) => { setProject(pRes.data); setAnalytics(aRes.data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>
  if (!analytics || !project) return (
    <div style={{ textAlign:'center', padding:'60px', color:'var(--light-gray)' }}>
      Failed to load analytics.
      <br/><br/>
      <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>← Dashboard</button>
    </div>
  )

  const priorityData = Object.entries(analytics.by_priority || {}).map(([name, value]) => ({ name, value }))
  const boardData    = (analytics.by_board    || []).map(b  => ({ name:b.name, tasks:b.count }))
  const assigneeData = Object.entries(analytics.by_assignee || {}).map(([name, value]) => ({ name, value }))
  const pct          = analytics.progress || 0
  const { total = 0, done = 0 } = analytics.task_stats || {}

  /* Radial progress data */
  const radialData = [{ name:'Progress', value:pct, fill: pct >= 75 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#2962ff' }]

  return (
    <div className="analytics-page">
      <div className="container">

        {/* Header */}
        <div style={{ display:'flex', gap:10, marginBottom:6, flexWrap:'wrap' }}>
          <button className="board-back" onClick={() => navigate(`/project/${id}`)}>
            <i className="fas fa-arrow-left"></i> Board
          </button>
          <button className="board-back" onClick={() => navigate('/analytics')} style={{ color:'var(--primary)' }}>
            <i className="fas fa-globe"></i> All Projects
          </button>
        </div>

        <h2 style={{ fontSize:'1.75rem', fontWeight:700, marginBottom:4 }}>
          <i className="fas fa-chart-bar" style={{ color:'var(--primary)', marginRight:10 }}></i>
          {project.name}
        </h2>
        <p style={{ color:'var(--light-gray)', marginBottom:24, fontSize:'0.9rem' }}>
          <span className={`project-status status-${project.status}`}>{project.status}</span>
          {project.start_date && <> &nbsp;·&nbsp; {project.start_date} → {project.end_date || 'TBD'}</>}
          &nbsp;·&nbsp; Created by {project.created_by?.username}
        </p>

        <div className="analytics-grid" style={{ gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))' }}>

          {/* Radial progress + stats */}
          <Card title="Overall Progress" icon="fa-tachometer-alt" span={1}>
            <div style={{ display:'flex', alignItems:'center', gap:16 }}>
              <ResponsiveContainer width={120} height={120}>
                <RadialBarChart cx="50%" cy="50%" innerRadius={35} outerRadius={55} data={radialData}
                  startAngle={90} endAngle={90 - (pct * 3.6)}>
                  <RadialBar dataKey="value" cornerRadius={6} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:'2.8rem', fontWeight:700, color:'var(--primary)', lineHeight:1 }}>{pct}%</div>
                <div style={{ color:'var(--light-gray)', fontSize:'0.85rem', marginTop:4 }}>
                  {done} of {total} tasks
                </div>
                <div className="progress-bar" style={{ height:6, marginTop:10 }}>
                  <div className="progress" style={{ width:`${pct}%` }}></div>
                </div>
              </div>
            </div>
            {analytics.overdue_count > 0 && (
              <div style={{ marginTop:14, padding:'8px 12px', background:'rgba(239,68,68,0.1)', borderRadius:8, fontSize:'0.85rem', color:'var(--danger)' }}>
                <i className="fas fa-exclamation-triangle"></i> {analytics.overdue_count} overdue task{analytics.overdue_count !== 1 ? 's' : ''}
              </div>
            )}
            {analytics.completed_this_week > 0 && (
              <div style={{ marginTop:8, padding:'8px 12px', background:'rgba(16,185,129,0.1)', borderRadius:8, fontSize:'0.85rem', color:'var(--success)' }}>
                <i className="fas fa-check-circle"></i> {analytics.completed_this_week} done this week
              </div>
            )}
          </Card>

          {/* Summary grid */}
          <Card title="Task Summary" icon="fa-tasks" span={1}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
              <StatNum value={total}                     label="Total"     color="var(--primary)"   icon="fa-list" />
              <StatNum value={done}                      label="Done"      color="var(--success)"   icon="fa-check-circle" />
              <StatNum value={total - done}              label="Remaining" color="var(--warning)"   icon="fa-clock" />
              <StatNum value={analytics.overdue_count}   label="Overdue"   color="var(--danger)"    icon="fa-times-circle" />
            </div>
          </Card>

          {/* Tasks by board — bar chart */}
          <Card title="Tasks by Column" icon="fa-columns" span={2} minH={220}>
            {boardData.some(d => d.tasks > 0) ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={boardData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                  <XAxis dataKey="name" tick={TICK_STYLE} />
                  <YAxis tick={TICK_STYLE} allowDecimals={false} />
                  <Tooltip {...CHART_TOOLTIP} formatter={v => [v, 'Tasks']} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <Bar dataKey="tasks" radius={[6,6,0,0]} name="Tasks">
                    {boardData.map((_, i) => <Cell key={i} fill={BOARD_COLORS[i % BOARD_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p style={{ color:'var(--light-gray)', fontSize:'0.87rem' }}>No tasks yet.</p>}
          </Card>

          {/* Tasks by priority — donut */}
          <Card title="Priority Breakdown" icon="fa-flag" span={1} minH={250}>
            {priorityData.some(d => d.value > 0) ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={priorityData.filter(d => d.value > 0)}
                      cx="50%" cy="50%" innerRadius={48} outerRadius={72}
                      paddingAngle={3} dataKey="value">
                      {priorityData.filter(d => d.value > 0).map((e, i) => (
                        <Cell key={i} fill={PRIORITY_COLORS[e.name] || '#888'} />
                      ))}
                    </Pie>
                    <Tooltip {...CHART_TOOLTIP} />
                    <Legend formatter={v => <span style={{ color:'var(--light-gray)', fontSize:'0.8rem', textTransform:'capitalize' }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ marginTop:8 }}>
                  {priorityData.map(d => (
                    <ProgressRow key={d.name} label={d.name.charAt(0).toUpperCase()+d.name.slice(1)}
                      value={d.value} total={total} color={PRIORITY_COLORS[d.name]} />
                  ))}
                </div>
              </>
            ) : <p style={{ color:'var(--light-gray)', fontSize:'0.87rem' }}>No tasks yet.</p>}
          </Card>

          {/* Team workload — horizontal bar */}
          {assigneeData.length > 0 && (
            <Card title="Team Workload" icon="fa-users" span={1} minH={200}>
              <ResponsiveContainer width="100%" height={Math.max(160, assigneeData.length * 40)}>
                <BarChart data={assigneeData} layout="vertical" margin={{ top:0, right:16, left:0, bottom:0 }}>
                  <XAxis type="number" tick={TICK_STYLE} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" tick={TICK_STYLE} width={90} />
                  <Tooltip {...CHART_TOOLTIP} formatter={v => [v, 'Tasks Assigned']} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                  <Bar dataKey="value" fill="var(--secondary)" radius={[0,6,6,0]} name="Tasks">
                    {assigneeData.map((_, i) => (
                      <Cell key={i} fill={['#00b8d4','#2962ff','#10b981','#f59e0b','#ef4444'][i % 5]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              {/* Assignee breakdown list */}
              <div style={{ marginTop:14 }}>
                {assigneeData.sort((a,b) => b.value - a.value).map((d, i) => (
                  <ProgressRow key={d.name} label={d.name} value={d.value} total={total}
                    color={['#00b8d4','#2962ff','#10b981','#f59e0b','#ef4444'][i % 5]} />
                ))}
              </div>
            </Card>
          )}

          {/* Unassigned tasks */}
          {total - Object.values(analytics.by_assignee || {}).reduce((s,v) => s+v, 0) > 0 && (
            <Card title="Unassigned Tasks" icon="fa-user-slash" span={1}>
              <div style={{ textAlign:'center', padding:'20px 0' }}>
                <div style={{ fontSize:'3rem', fontWeight:700, color:'var(--warning)' }}>
                  {total - Object.values(analytics.by_assignee || {}).reduce((s,v) => s+v, 0)}
                </div>
                <div style={{ color:'var(--light-gray)', fontSize:'0.87rem', marginTop:6 }}>
                  tasks have no assignee
                </div>
                <button className="btn btn-outline btn-sm" style={{ marginTop:14 }}
                  onClick={() => navigate(`/project/${id}`)}>
                  <i className="fas fa-columns"></i> Open Board to Assign
                </button>
              </div>
            </Card>
          )}

        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════
   Router: no id → Global, id → ProjectAnalytics
════════════════════════════════════════════════════════════ */
export default function AnalyticsPage() {
  const { id } = useParams()
  return id ? <ProjectAnalytics id={id} /> : <GlobalAnalytics />
}
