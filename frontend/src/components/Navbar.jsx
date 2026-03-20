import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const { user, isLoggedIn, logout } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const isActive  = (path) => location.pathname === path || location.pathname.startsWith(path + '/') ? 'active' : ''

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <header>
      <div className="container">
        <nav className="navbar">
          {/* Logo */}
          <Link to={isLoggedIn ? '/dashboard' : '/'} className="logo">
            <i className="fas fa-project-diagram"></i>
            <span>StriveSphere</span>
          </Link>

          {/* Nav links */}
          <ul className="nav-links">
            {!isLoggedIn && (
              <>
                <li><Link to="/" className={isActive('/')}>Home</Link></li>
                <li><a href="#features">Features</a></li>
              </>
            )}
            {isLoggedIn && (
              <>
                <li><Link to="/dashboard"  className={isActive('/dashboard')}>Dashboard</Link></li>
                <li><Link to="/analytics"  className={isActive('/analytics')}>Analytics</Link></li>
                <li><Link to="/teams"      className={isActive('/teams')}>Teams</Link></li>
              </>
            )}
          </ul>

          {/* Auth buttons */}
          <div className="auth-buttons">
            {isLoggedIn ? (
              <>
                <NotificationBell />
                <Link to="/profile" className="btn btn-outline btn-sm">
                  <i className="fas fa-user"></i>
                  {user?.username || 'Profile'}
                </Link>
                <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                  <i className="fas fa-sign-out-alt"></i>Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login"    className="btn btn-outline"><i className="fas fa-sign-in-alt"></i>Login</Link>
                <Link to="/register" className="btn btn-primary"><i className="fas fa-user-plus"></i>Sign Up</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
