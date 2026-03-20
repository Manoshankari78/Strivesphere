import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const SLIDES = [
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1400&q=80',
  'https://images.unsplash.com/photo-1552664730-d307ca884978?w=1400&q=80',
  'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=1400&q=80',
]

const FEATURES = [
  { icon: 'fa-layer-group', title: 'Project Boards', desc: "Kanban, List, and Calendar views that adapt to your team's workflow." },
  { icon: 'fa-tasks', title: 'Task Management', desc: 'Create, assign, and track tasks with priorities, labels, and due dates.' },
  { icon: 'fa-comments', title: 'Collaboration', desc: 'Real-time comments with @mentions and notification alerts.' },
  { icon: 'fa-robot', title: 'AI Assistant', desc: 'Built-in AI for deadline predictions and smart project insights.' },
  { icon: 'fa-chart-line', title: 'Analytics', desc: 'Visual dashboards for progress, priority breakdown, and team workload.' },
  { icon: 'fa-users', title: 'Team Management', desc: 'Create teams, invite members, and manage roles with permissions.' },
]

export default function HomePage() {
  const [current, setCurrent] = useState(0)
  const { isLoggedIn }        = useAuth()
  const navigate              = useNavigate()

  useEffect(() => {
    const t = setInterval(() => setCurrent(p => (p + 1) % SLIDES.length), 5000)
    return () => clearInterval(t)
  }, [])

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="slideshow">
          {SLIDES.map((src, i) => (
            <div key={i} className={`slide ${i === current ? 'active' : ''}`}
              style={{ backgroundImage: `url('${src}')` }} />
          ))}
        </div>
        <div className="container">
          <div className="hero-content fade-in">
            <h1>Streamline Your Team's Productivity</h1>
            <p>
              StriveSphere is a collaborative project management platform that helps
              teams organize, track, and manage their work — powered by an intelligent AI assistant.
            </p>
            <div className="hero-buttons">
              <button className="btn btn-primary"
                onClick={() => navigate(isLoggedIn ? '/dashboard' : '/register')}>
                <i className="fas fa-rocket"></i>Get Started
              </button>
              <a href="#features" className="btn btn-outline">
                <i className="fas fa-info-circle"></i>Learn More
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features" id="features">
        <div className="container">
          <h2 className="section-title">Powerful Features</h2>
          <div className="features-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="feature-card glass fade-in">
                <div className="feature-icon"><i className={`fas ${f.icon}`}></i></div>
                <h3>{f.title}</h3>
                <p style={{ color: 'var(--light-gray)', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
