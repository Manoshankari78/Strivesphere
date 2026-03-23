# StriveSphere — Collaborative Project Management Tool

> A full-stack web application combining Trello/Asana-like project management with an integrated AI assistant, real-time notifications, team collaboration, and detailed analytics.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Features](#4-features)
5. [Database Schema](#5-database-schema)
6. [API Reference](#6-api-reference)
7. [Backend Setup](#7-backend-setup)
8. [Frontend Setup](#8-frontend-setup)
9. [Environment Configuration](#9-environment-configuration)
10. [Team Invitation Flow](#10-team-invitation-flow)
11. [Email Notifications](#11-email-notifications)
12. [AI Chatbot](#12-ai-chatbot)
13. [Running in Production](#13-running-in-production)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. Project Overview

StriveSphere is a collaborative project management platform built as a college project. It enables teams to manage projects efficiently with full CRUD operations, a Kanban board, team invitations with accept/decline workflow, email + in-app notifications, and an AI-powered project assistant.

### Modules

| Module | Description |
|--------|-------------|
| **A** | User authentication, profiles, JWT, team management |
| **B** | Project & task management — Kanban, List, Calendar views |
| **C** | Real-time collaboration — comments, @mentions, notifications |
| **D** | AI chatbot powered by Gemini (Google-GenerativeAI) |
| **E** | File attachments, project analytics & reporting |

---

## 2. Tech Stack

### Backend
| Tool | Version | Purpose |
|------|---------|---------|
| Python | 3.10+ | Runtime |
| Django | 4.2 | Web framework |
| Django REST Framework | 3.14 | REST API |
| djangorestframework-simplejwt | 5.3 | JWT authentication |
| django-cors-headers | 4.3 | Cross-origin requests |
| Pillow | 10.0 | Image/avatar uploads |
| google-generativeai | Latest | AI chatbot |
| SQLite | Built-in | Database (no setup needed) |

### Frontend
| Tool | Version | Purpose |
|------|---------|---------|
| React | 18.2 | UI framework |
| Vite | 5.1 | Build tool & dev server |
| React Router | 6.22 | Client-side routing |
| Axios | 1.6 | HTTP client with JWT interceptors |
| @hello-pangea/dnd | 16.5 | Drag-and-drop Kanban |
| Recharts | 2.12 | Analytics charts |

---

## 3. Project Structure

```
strivesphere/
│
├── backend/                        ← Django project
│   ├── manage.py
│   ├── requirements.txt
│   ├── db.sqlite3                  ← Auto-created on first migrate
│   │
│   ├── core/                       ← Django settings & routing
│   │   ├── settings.py             ← DB, email, JWT, CORS config
│   │   ├── urls.py                 ← Root URL dispatcher
│   │   └── wsgi.py
│   │
│   ├── accounts/                   ← Module A: Users & Teams
│   │   ├── models.py               ← User, Team, TeamMember, TeamInvitation
│   │   ├── serializers.py
│   │   ├── views.py                ← Auth, profile, invite, accept/decline
│   │   ├── urls.py
│   │   └── admin.py
│   │
│   ├── projects/                   ← Module B, C, E
│   │   ├── models.py               ← Project, Board, Task, Comment, Attachment,
│   │   │                              Notification, ActivityLog
│   │   ├── serializers.py
│   │   ├── views.py                ← All CRUD + analytics + notifications
│   │   ├── urls.py
│   │   └── admin.py
│   │
│   └── ai/                         ← Module D: AI chatbot
│       ├── models.py               ← AIChatHistory
│       ├── views.py                ← Claude API integration
│       └── urls.py
│
└── frontend/                       ← React + Vite app
    ├── package.json
    ├── vite.config.js              ← Dev proxy → Django
    ├── index.html
    │
    └── src/
        ├── main.jsx                ← Entry point
        ├── App.jsx                 ← Routes + providers
        ├── index.css               ← Global styles + CSS variables
        │
        ├── context/
        │   ├── AuthContext.jsx     ← Login/logout/session state
        │   └── ToastContext.jsx    ← Global toast notifications
        │
        ├── services/
        │   └── api.js              ← All Axios calls + JWT auto-refresh
        │
        ├── components/
        │   ├── Navbar.jsx          ← Sticky header with auth state
        │   ├── NotificationBell.jsx← Bell icon with 15s polling
        │   ├── AIChatbot.jsx       ← Floating AI chat window
        │   └── TaskModal.jsx       ← Task detail/edit/comments/attachments
        │
        └── pages/
            ├── HomePage.jsx        ← Landing page with slideshow
            ├── LoginPage.jsx       ← JWT login
            ├── RegisterPage.jsx    ← Registration with role select
            ├── Dashboard.jsx       ← Projects CRUD + invitation inbox
            ├── ProjectBoard.jsx    ← Kanban / List / Calendar views
            ├── ProfilePage.jsx     ← Edit profile + avatar upload
            ├── TeamPage.jsx        ← Teams + send invitations + track status
            └── AnalyticsPage.jsx   ← Global & per-project analytics
```

---

## 4. Features

### ✅ Module A — Authentication & User Management
- Register with username, email, password, role (Admin / Member / Viewer)
- Login with JWT — access token (60 min) + refresh token (7 days)
- Auto-refresh: Axios interceptor silently refreshes expired tokens
- Edit profile: username, email, name, role, avatar upload
- Role-based access (enforced on backend)

### ✅ Team Invitation System
- **Invite by username or email** from the Teams page
- Invitation is **NOT added immediately** — creates a `TeamInvitation` with `status=pending`
- Invited user receives:
  - **In-app notification** (visible in the bell icon)
  - **Email notification** with invitation details and personal message
- **Dashboard inbox**: pending invitations appear as a yellow banner at the top
- Invitee clicks **Accept** → becomes a `TeamMember`, sees shared projects
- Invitee clicks **Decline** → invitation marked declined, inviter is notified
- Team owner can **Revoke** pending invitations from the Invitations tab
- All invitations tracked with status: `pending` / `accepted` / `declined`

### ✅ Module B — Project & Task Management
- Full project CRUD: Create, Read (detail modal), Update, Delete
- Projects show: status, progress bar, task count, due date, overdue warning
- Dashboard: search, filter by status, sort by name/progress/date
- Auto-creates 4 Kanban columns on project creation: **To Do → In Progress → Review → Done**
- Task CRUD: title, description, priority (low/medium/high/critical), assignee, due date, labels
- Three board views: **Kanban** (drag-and-drop), **List** (sortable table), **Calendar** (monthly)
- Drag tasks between columns — optimistic update with server sync

### ✅ Module C — Collaboration & Notifications
- Comments on tasks with `@mention` support
- `@mention` triggers in-app + email notification to the mentioned user
- Notification bell with **15-second polling** for unread count
- Dismiss individual notifications or mark all read
- Activity log per project (who did what, when)

### ✅ Module D — AI Chatbot
- Floating robot button on every page when logged in
- Powered by Google Gemini
- Project-aware: sends current board state, overdue count, task breakdown as context
- Chat history saved to database per user per project

### ✅ Module E — File Management & Analytics
- File attachments per task (any file type, stored in `/media/attachments/`)
- Inline file viewer with type icons (PDF, image, Word, ZIP, etc.)
- **Global Analytics** (`/analytics`): overview across all projects
  - Status pie chart, progress bar chart, project list with drill-down
- **Per-project Analytics** (`/project/:id/analytics`):
  - Radial progress gauge, task summary grid
  - Column breakdown bar chart
  - Priority donut chart with breakdown bars
  - Team workload horizontal bar chart per assignee
  - Unassigned tasks count

---

## 5. Database Schema

### accounts_user
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | Auto-generated |
| username | VARCHAR(150) | Unique |
| email | VARCHAR(254) | Unique |
| password | VARCHAR(128) | Hashed (Django) |
| role | ENUM | admin / member / viewer |
| first_name, last_name | VARCHAR | Optional |
| avatar | ImageField | Stored in /media/avatars/ |
| created_at, updated_at | DateTime | Auto |

### accounts_team
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| name | VARCHAR(100) | |
| description | TEXT | |
| created_by | FK → User | |
| created_at | DateTime | |

### accounts_teammember
| Field | Type | Notes |
|-------|------|-------|
| team | FK → Team | |
| user | FK → User | |
| role | ENUM | owner / admin / member |
| joined_at | DateTime | Set when invitation accepted |

### accounts_teaminvitation ⭐
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| team | FK → Team | |
| invited_user | FK → User | Person being invited |
| invited_by | FK → User | Person sending the invite |
| role | VARCHAR | Role they will get on accept |
| status | ENUM | **pending** / accepted / declined |
| message | TEXT | Optional personal message |
| created_at | DateTime | When invitation was sent |
| responded_at | DateTime | When accepted/declined |

### projects_project
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| name | VARCHAR(100) | |
| description | TEXT | |
| team | FK → Team | Optional |
| created_by | FK → User | |
| status | ENUM | active / archived / completed |
| start_date, end_date | Date | Optional |

### projects_board
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| project | FK → Project | |
| name | VARCHAR(100) | To Do / In Progress / Review / Done |
| position | INT | Display order |

### projects_task
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| title | VARCHAR(200) | |
| description | TEXT | |
| board | FK → Board | Which column it's in |
| assigned_to | FK → User | Nullable |
| created_by | FK → User | |
| priority | ENUM | low / medium / high / critical |
| due_date | DateTime | Nullable |
| labels | JSON | Array of strings |
| position | INT | Order within column |

### projects_comment
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| task | FK → Task | |
| user | FK → User | |
| content | TEXT | Supports @mentions |
| mentions | JSON | Array of user IDs mentioned |

### projects_notification
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| user | FK → User | Recipient |
| type | ENUM | task_assigned / mentioned / comment / project_update / due_date |
| content | TEXT | |
| related_id | UUID | Task/project/invitation ID |
| status | ENUM | unread / read |

### projects_activitylog
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| project | FK → Project | |
| user | FK → User | Who did the action |
| action | VARCHAR(400) | Human-readable description |

---

## 6. API Reference

### Authentication
```
POST   /api/token/                  Login → returns access + refresh tokens
POST   /api/token/refresh/          Refresh access token
POST   /api/auth/register/          Register new user
GET    /api/auth/profile/           Get current user profile
PATCH  /api/auth/profile/           Update profile (multipart for avatar)
GET    /api/users/                  List all users (for assignment dropdowns)
```

### Teams & Invitations
```
GET    /api/teams/                              List my teams
POST   /api/teams/                              Create team
GET    /api/teams/{id}/                         Team detail
DELETE /api/teams/{id}/                         Delete team (owner only)
POST   /api/teams/{id}/invite/                  Send invitation (does NOT add immediately)
GET    /api/teams/{id}/invitations/             List all invitations for team
DELETE /api/teams/{id}/invitations/             Revoke pending invitation

GET    /api/invitations/                        My pending invitations (inbox)
POST   /api/invitations/{id}/respond/           Accept or decline  { "action": "accept"|"decline" }

DELETE /api/teams/{id}/members/{user_id}/       Remove member
```

### Projects
```
GET    /api/projects/               List projects (creator + team member)
POST   /api/projects/               Create project (auto-creates 4 boards)
GET    /api/projects/{id}/          Project detail with boards + tasks
PATCH  /api/projects/{id}/          Update project
DELETE /api/projects/{id}/          Delete project
GET    /api/projects/{id}/boards/   Boards with nested tasks
GET    /api/projects/{id}/analytics/ Analytics data
GET    /api/projects/{id}/activity/  Activity log
```

### Tasks
```
POST   /api/tasks/                  Create task
GET    /api/tasks/{id}/             Task detail
PATCH  /api/tasks/{id}/             Update task (also moves between boards)
DELETE /api/tasks/{id}/             Delete task

GET    /api/tasks/{id}/comments/    List comments
POST   /api/tasks/{id}/comments/    Post comment (triggers @mention notifications)

GET    /api/tasks/{id}/attachments/ List attachments
POST   /api/tasks/{id}/attachments/ Upload file (multipart)
DELETE /api/attachments/{id}/       Delete attachment
```

### Notifications
```
GET    /api/notifications/              All notifications (newest first)
GET    /api/notifications/unread-count/ Lightweight count endpoint (polled every 15s)
POST   /api/notifications/mark-all-read/ Mark all as read
PATCH  /api/notifications/{id}/         Mark single as read
DELETE /api/notifications/{id}/         Delete notification
```

### AI
```
POST   /api/ai/chat/     Send message { "query": "...", "project_id": "..." }
GET    /api/ai/history/  Chat history (optional ?project=<id>)
```

---

## 7. Backend Setup

### Step 1 — Create virtual environment
```bash
cd strivesphere/backend
python -m venv venv

# Activate:
# macOS/Linux:
source venv/bin/activate
# Windows:
venv\Scripts\activate
```

### Step 2 — Install dependencies
```bash
pip install -r requirements.txt
```

### Step 3 — Configure settings
Open `core/settings.py` and update:
```python
# Email (see Section 9)
EMAIL_HOST_USER     = 'your-gmail@gmail.com'
EMAIL_HOST_PASSWORD = 'xxxx xxxx xxxx xxxx'   # Google App Password

# AI (see Section 12)
GEMINI_API_KEY = 'your-gemini-api-key'
GEMINI_MODEL = 'gemini-2.5-flash-lite'
```

### Step 4 — Run database migrations
```bash
python manage.py makemigrations accounts projects ai
python manage.py migrate
```

### Step 5 — Create admin user
```bash
python manage.py createsuperuser
```

### Step 6 — Start the server
```bash
python manage.py runserver
```
- API base:   http://127.0.0.1:8000/api/
- Admin panel: http://127.0.0.1:8000/admin/

---

## 8. Frontend Setup

### Step 1 — Install dependencies
```bash
cd strivesphere/frontend
npm install
```

### Step 2 — Start dev server
```bash
npm run dev
```
- App runs at: **http://localhost:5173**
- Vite proxies `/api` and `/media` requests to Django automatically — no CORS issues in development.

### Step 3 — Build for production
```bash
npm run build
# Output in: frontend/dist/
```

---

## 9. Environment Configuration

All configuration lives in `backend/core/settings.py`.

### Email (Gmail SMTP)

1. Enable **2-Step Verification** on your Google account
2. Go to: Google Account → Security → 2-Step Verification → **App Passwords**
3. Create an app password for "Mail" → copy the 16-character password

```python
EMAIL_BACKEND       = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST          = 'smtp.gmail.com'
EMAIL_PORT          = 587
EMAIL_USE_TLS       = True
EMAIL_HOST_USER     = 'your-email@gmail.com'
EMAIL_HOST_PASSWORD = 'abcd efgh ijkl mnop'   # 16-char app password (no spaces)
DEFAULT_FROM_EMAIL  = 'StriveSphere <your-email@gmail.com>'
```

**To test without real email** (prints to terminal):
```python
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
```

### Gemini API Key

Get your key from https://makersuite.google.com/app/apikey
```python
GEMINI_API_KEY = 'AI-mnt-api03-...'
```

### JWT Token Lifetime
```python
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME':  timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS':  True,
}
```

---

## 10. Team Invitation Flow

This is a key feature — invitations require explicit acceptance before the user joins a team.

```
Inviter (Team Owner/Admin)
    │
    ▼
Teams Page → "Send Invitation" button
    │
    ├── Enters username/email + role + optional message
    │
    ▼
POST /api/teams/{id}/invite/
    │
    ├── Creates TeamInvitation (status=pending)
    ├── Creates in-app Notification for invited user
    └── Sends email to invited user
    
Invited User
    │
    ├── Sees notification badge on bell icon
    ├── Sees yellow "Pending Invitations" banner on Dashboard
    │
    ▼
Clicks "Accept" → POST /api/invitations/{id}/respond/ { "action": "accept" }
    │
    ├── Creates TeamMember record
    ├── Updates invitation status → accepted
    ├── Dashboard reloads projects (now includes team's shared projects)
    └── Notifies inviter of acceptance

         OR

Clicks "Decline" → POST /api/invitations/{id}/respond/ { "action": "decline" }
    │
    ├── Updates invitation status → declined
    └── Notifies inviter of decline

Team Owner
    │
    └── Can revoke pending invitations from Teams → Invitations tab
```

---

## 11. Email Notifications

The following actions trigger email notifications:

| Trigger | Recipient | Subject |
|---------|-----------|---------|
| Team invitation sent | Invited user | `[StriveSphere] {inviter} invited you to join "{team}"` |
| Task assigned | Assignee | `[StriveSphere] Task assigned to you: {task title}` |
| @mention in comment | Mentioned user | `[StriveSphere] You were mentioned in "{task title}"` |
| Invitation accepted | Inviter | In-app only |
| You joined a team | New member | `[StriveSphere] You joined "{team name}"` |

All emails use `fail_silently=True` so a misconfigured SMTP server never breaks task creation.

---

## 12. AI Chatbot

The AI assistant is powered by **Google Gemini API**.

### Context-Aware Responses
The chatbot receives the following context for each query:
- Current project name and description
- Task breakdown by status (To Do / In Progress / Review / Done)
- Overdue tasks count
- Team members list
- Recent activity log

### Chat History
- All conversations saved to `AIChatHistory` model
- Scoped per user per project
- Accessible via `/api/ai/history/`

### Rate Limiting
- No explicit rate limiting implemented (Gemini handles this)
- Consider adding Django throttling if needed for production

---

## 13. Running in Production

### Backend (Django)

1. **Environment Variables**
   ```bash
   # Create .env file in backend/
   SECRET_KEY=your-django-secret-key
   DEBUG=False
   ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
   DATABASE_URL=sqlite:///db.sqlite3  # Or PostgreSQL/MySQL
   EMAIL_HOST_USER=your-email@gmail.com
   EMAIL_HOST_PASSWORD=app-password
   GEMINI_API_KEY=your-api-key
   ```

2. **Static Files**
   ```bash
   python manage.py collectstatic
   ```

3. **WSGI Server (Gunicorn)**
   ```bash
   pip install gunicorn
   gunicorn core.wsgi:application --bind 0.0.0.0:8000
   ```

4. **Reverse Proxy (Nginx)**
   ```
   server {
       listen 80;
       server_name yourdomain.com;

       location / {
           proxy_pass http://127.0.0.1:8000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }

       location /media/ {
           alias /path/to/strivesphere/backend/media/;
       }

       location /static/ {
           alias /path/to/strivesphere/backend/static/;
       }
   }
   ```

### Frontend (React)

1. **Build for Production**
   ```bash
   cd frontend
   npm run build
   ```

2. **Serve Static Files**
   - Copy `frontend/dist/` to your web server
   - Or use Nginx to serve the built files

3. **Nginx Configuration for SPA**
   ```
   server {
       listen 80;
       server_name yourdomain.com;
       root /path/to/dist;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       location /api/ {
           proxy_pass http://127.0.0.1:8000/api/;
           proxy_set_header Host $host;
       }

       location /media/ {
           proxy_pass http://127.0.0.1:8000/media/;
       }
   }
   ```

### SSL Certificate (Let's Encrypt)
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## 14. Troubleshooting

### Common Issues

**1. CORS Errors in Development**
- Ensure Django is running on port 8000
- Vite dev server proxies `/api` and `/media` automatically
- Check `frontend/vite.config.js` proxy settings

**2. Email Not Sending**
- Verify Gmail app password (16 characters, no spaces)
- Check `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` in settings.py
- Use console backend for testing: `EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'`

**3. AI Chatbot Not Working**
- Verify `GEMINI_API_KEY` is set correctly
- Check API quota on Google AI Studio
- Ensure `google-generativeai` is installed: `pip install google-generativeai`

**4. File Uploads Not Working**
- Check `MEDIA_ROOT` and `MEDIA_URL` in settings.py
- Ensure `/media/` directory is writable by Django process
- For production, configure web server to serve media files

**5. Database Migration Errors**
```bash
python manage.py showmigrations  # Check status
python manage.py migrate --fake-initial  # If needed
```

**6. JWT Token Issues**
- Access tokens expire in 60 minutes
- Refresh tokens last 7 days
- Check browser dev tools → Application → Local Storage for tokens

**7. Drag-and-Drop Not Working**
- Ensure `@hello-pangea/dnd` is installed
- Check browser console for React DnD errors
- Verify task positions are updating correctly

**8. Notifications Not Appearing**
- Check 15-second polling interval in `NotificationBell.jsx`
- Verify user permissions for the project
- Check Django admin for notification records

### Debug Commands
```bash
# Backend
python manage.py shell  # Interactive Django shell
python manage.py dbshell  # Direct database access

# Frontend
npm run dev -- --host  # Expose dev server to network
```

### Logs
- Django logs: Check terminal where `runserver` is running
- Nginx logs: `/var/log/nginx/error.log`
- Browser console: F12 → Console tab

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow PEP 8 for Python code
- Use ESLint for JavaScript/React code
- Write tests for new features
- Update documentation as needed

---

*Last updated: March 23, 2026*

### What it knows
When you are on a project board page, the chatbot automatically receives context:
- Project name and status
- Total task count and overdue count
- Board breakdown (how many tasks in each column)
- Titles of the most recent 8 tasks with their priority

### Example prompts
- *"Which tasks are most at risk of missing deadlines?"*
- *"Suggest how to prioritize the remaining tasks"*
- *"What's the best way to move this project to completion?"*
- *"How should I split the In Progress tasks among team members?"*

### Without an API key
The chatbot gracefully falls back to a message explaining it needs configuration, without breaking any other feature.

---

## 13. Running in Production

### Django
```bash
# Install gunicorn
pip install gunicorn

# Collect static files
python manage.py collectstatic

# Run with gunicorn
gunicorn core.wsgi:application --bind 0.0.0.0:8000 --workers 4
```

### React
```bash
cd frontend
npm run build
# Serve the dist/ folder with nginx or any static file server
```

### Key production changes in settings.py
```python
DEBUG = False
SECRET_KEY = 'your-very-long-random-secret-key-here'
ALLOWED_HOSTS = ['yourdomain.com', 'www.yourdomain.com']
```

---

## 14. Troubleshooting

### `ModuleNotFoundError: No module named 'accounts'`
Make sure you run commands from the `backend/` directory with the virtual environment activated.

### `django.db.utils.OperationalError: no such table`
Run migrations:
```bash
python manage.py makemigrations accounts projects ai
python manage.py migrate
```

### `SMTPAuthenticationError` for email
- Make sure you are using a **Google App Password**, not your regular Gmail password
- Check that 2-Step Verification is enabled on your Google account
- Use the console backend during development to avoid this entirely

### JWT 401 errors on frontend
The Axios interceptor auto-refreshes tokens. If you see persistent 401s:
1. Clear `localStorage` in browser DevTools
2. Log in again

### Vite proxy not working
Make sure Django is running on port `8000` before starting Vite. The proxy is configured in `vite.config.js`:
```js
proxy: {
  '/api': 'http://127.0.0.1:8000',
  '/media': 'http://127.0.0.1:8000',
}
```

### Tasks not showing on Kanban board
The `board_id` field must be returned by the API (not `write_only`). Verify `projects/serializers.py` has:
```python
board_id = serializers.UUIDField()  # NOT write_only=True
```

### Drag and drop not working
UUID comparison issue — all `droppableId` values must be strings. Verified fix in `ProjectBoard.jsx`:
```js
droppableId={String(board.id)}
```

---

## Quick Start Checklist

```
□  cd backend && python -m venv venv && source venv/bin/activate
□  pip install -r requirements.txt
□  Edit core/settings.py → set EMAIL_HOST_PASSWORD and GEMINI_API_KEY
□  python manage.py makemigrations accounts projects ai
□  python manage.py migrate
□  python manage.py createsuperuser
□  python manage.py runserver

□  (new terminal) cd frontend && npm install && npm run dev
□  Open http://localhost:5173
□  Register two accounts to test the invitation flow
```

---

*StriveSphere — Built with Django REST Framework + React*
