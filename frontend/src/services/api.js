import axios from 'axios'

const BASE = '/api'

// ── Auto-attach JWT ────────────────────────────────────────
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('access')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Auto-refresh on 401 ────────────────────────────────────
axios.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const refresh = localStorage.getItem('refresh')
        if (!refresh) throw new Error('No refresh token')
        const { data } = await axios.post(`${BASE}/token/refresh/`, { refresh })
        localStorage.setItem('access', data.access)
        original.headers.Authorization = `Bearer ${data.access}`
        return axios(original)
      } catch {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────
export const loginUser     = (data) => axios.post(`${BASE}/token/`, data)
export const registerUser  = (data) => axios.post(`${BASE}/auth/register/`, data)
export const getProfile    = ()     => axios.get(`${BASE}/auth/profile/`)
export const updateProfile = (data) => axios.patch(`${BASE}/auth/profile/`, data, {
  headers: { 'Content-Type': 'multipart/form-data' },
})
export const getUsers = () => axios.get(`${BASE}/users/`)

// ── Teams ─────────────────────────────────────────────────
export const getTeams     = ()               => axios.get(`${BASE}/teams/`)
export const createTeam   = (data)           => axios.post(`${BASE}/teams/`, data)
export const getTeam      = (id)             => axios.get(`${BASE}/teams/${id}/`)
export const deleteTeam   = (id)             => axios.delete(`${BASE}/teams/${id}/`)
export const inviteMember = (teamId, data)   => axios.post(`${BASE}/teams/${teamId}/invite/`, data)
export const removeMember = (teamId, userId) => axios.delete(`${BASE}/teams/${teamId}/members/${userId}/`)

// ── Projects ──────────────────────────────────────────────
export const getProjects   = ()         => axios.get(`${BASE}/projects/`)
export const createProject = (data)     => axios.post(`${BASE}/projects/`, data)
export const getProject    = (id)       => axios.get(`${BASE}/projects/${id}/`)
export const updateProject = (id, data) => axios.patch(`${BASE}/projects/${id}/`, data)
export const deleteProject = (id)       => axios.delete(`${BASE}/projects/${id}/`)

// ── Boards ────────────────────────────────────────────────
export const getBoards   = (projectId)       => axios.get(`${BASE}/projects/${projectId}/boards/`)
export const createBoard = (projectId, data) => axios.post(`${BASE}/projects/${projectId}/boards/`, data)

// ── Tasks ─────────────────────────────────────────────────
export const getMyTasks   = ()        => axios.get(`${BASE}/tasks/`)
export const createTask   = (data)    => axios.post(`${BASE}/tasks/`, data)
export const getTask      = (id)      => axios.get(`${BASE}/tasks/${id}/`)
export const updateTask   = (id, data)=> axios.patch(`${BASE}/tasks/${id}/`, data)
export const deleteTask   = (id)      => axios.delete(`${BASE}/tasks/${id}/`)

// ── Comments ──────────────────────────────────────────────
export const getComments = (taskId)        => axios.get(`${BASE}/tasks/${taskId}/comments/`)
export const postComment = (taskId, data)  => axios.post(`${BASE}/tasks/${taskId}/comments/`, data)

// ── Notifications ─────────────────────────────────────────
export const getNotifications = ()    => axios.get(`${BASE}/notifications/`)
export const getUnreadCount   = ()    => axios.get(`${BASE}/notifications/unread-count/`)
export const markRead         = (id)  => axios.patch(`${BASE}/notifications/${id}/`, { status: 'read' })
export const deleteNotif      = (id)  => axios.delete(`${BASE}/notifications/${id}/`)
export const markAllRead      = ()    => axios.post(`${BASE}/notifications/mark-all-read/`)

// ── Activity ──────────────────────────────────────────────
export const getActivityLog = (projectId) => axios.get(`${BASE}/projects/${projectId}/activity/`)

// ── Attachments ───────────────────────────────────────────
export const getAttachments   = (taskId)       => axios.get(`${BASE}/tasks/${taskId}/attachments/`)
export const uploadFile       = (taskId, data) => axios.post(`${BASE}/tasks/${taskId}/attachments/`, data, {
  headers: { 'Content-Type': 'multipart/form-data' },
})
export const deleteAttachment = (id) => axios.delete(`${BASE}/attachments/${id}/`)

// ── Analytics ─────────────────────────────────────────────
export const getAnalytics = (projectId) => axios.get(`${BASE}/projects/${projectId}/analytics/`)

// ── AI ────────────────────────────────────────────────────
export const sendChatMessage = (data) => axios.post(`${BASE}/ai/chat/`, data)
export const getChatHistory  = (pid)  => axios.get(`${BASE}/ai/history/${pid ? `?project=${pid}` : ''}`)

// ── Team Invitations ──────────────────────────────────────
export const getMyInvitations     = ()                   => axios.get(`${BASE}/invitations/`)
export const respondInvitation    = (invId, action)      => axios.post(`${BASE}/invitations/${invId}/respond/`, { action })
export const getTeamInvitations   = (teamId)             => axios.get(`${BASE}/teams/${teamId}/invitations/`)
export const revokeInvitation     = (teamId, invId)      => axios.delete(`${BASE}/teams/${teamId}/invitations/`, { data: { invitation_id: invId } })
