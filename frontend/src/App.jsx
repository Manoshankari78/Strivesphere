import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'

import Navbar        from './components/Navbar'
import AIChatbot     from './components/AIChatbot'

import HomePage      from './pages/HomePage'
import LoginPage     from './pages/LoginPage'
import RegisterPage  from './pages/RegisterPage'
import Dashboard     from './pages/Dashboard'
import ProjectBoard  from './pages/ProjectBoard'
import ProfilePage   from './pages/ProfilePage'
import TeamPage      from './pages/TeamPage'
import AnalyticsPage from './pages/AnalyticsPage'

function ProtectedRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

function PublicRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>
  return !isLoggedIn ? children : <Navigate to="/dashboard" replace />
}

function AppContent() {
  const { isLoggedIn } = useAuth()
  return (
    <>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/"         element={<PublicRoute><HomePage /></PublicRoute>} />
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Protected */}
        <Route path="/dashboard"              element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/project/:id"            element={<ProtectedRoute><ProjectBoard /></ProtectedRoute>} />
        <Route path="/project/:id/analytics"  element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
        <Route path="/analytics"              element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
        <Route path="/profile"                element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/teams"                  element={<ProtectedRoute><TeamPage /></ProtectedRoute>} />

        {/* 404 */}
        <Route path="*" element={
          <div className="not-found">
            <h1>404</h1>
            <h2>Page Not Found</h2>
            <p style={{ color:'var(--light-gray)', margin:'14px 0 28px' }}>
              The page you're looking for doesn't exist.
            </p>
            <a href="/" className="btn btn-primary"><i className="fas fa-home"></i>Go Home</a>
          </div>
        } />
      </Routes>

      {isLoggedIn && <AIChatbot />}
    </>
  )
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AuthProvider>
    </Router>
  )
}
