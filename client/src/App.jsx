import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import useQueueStore from './store/useQueueStore';
import { useSocket } from './hooks/useSocket';
import { fetchQueue, fetchHead, login, register } from './services/api';
import HeadView from './components/HeadView';
import QueueView from './components/QueueView';
import TaskForm from './components/TaskForm';
import SchedulingModeSelector from './components/SchedulingModeSelector';
import './App.css';

export default function App() {
  const { user, setUser, setQueue, setHead, setMode, logout } = useQueueStore();
  const [showForm, setShowForm] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');

  // Initialize socket when user is authenticated
  useSocket(user?.id);

  // On mount: restore session from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('piflow_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      setMode(parsed.schedulingMode || 'LSTF');
      // Load initial queue from REST
      fetchQueue().then((r) => setQueue(r.data.queue)).catch(() => {});
      fetchHead().then((r) => setHead(r.data.head)).catch(() => {});
    }
  }, []);

  // ── Auth handlers ──────────────────────────────────────────────────────────
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      let res;
      if (authMode === 'login') {
        res = await login(authForm.email, authForm.password);
      } else {
        res = await register(authForm.name, authForm.email, authForm.password);
      }
      const { token, user: userData } = res.data;
      localStorage.setItem('piflow_token', token);
      localStorage.setItem('piflow_user', JSON.stringify(userData));
      setUser(userData);
      setMode(userData.schedulingMode || 'LSTF');
      fetchQueue().then((r) => setQueue(r.data.queue)).catch(() => {});
      fetchHead().then((r) => setHead(r.data.head)).catch(() => {});
    } catch (err) {
      setAuthError(err.response?.data?.error || 'Authentication failed');
    }
  };

  // ── Auth screen ──────────────────────────────────────────────────────────
  if (!user) {
    return (
      <div className="auth-screen">
        <Toaster position="top-right" />
        <div className="auth-card">
          <div className="auth-logo">
            <span className="logo-icon">⚡</span>
            <h1>Piflow</h1>
            <p>Dynamic Priority Scheduler</p>
          </div>

          <div className="auth-tabs">
            <button
              className={authMode === 'login' ? 'tab-active' : ''}
              onClick={() => setAuthMode('login')}
            >
              Login
            </button>
            <button
              className={authMode === 'register' ? 'tab-active' : ''}
              onClick={() => setAuthMode('register')}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth} className="auth-form">
            {authMode === 'register' && (
              <input
                placeholder="Full Name"
                value={authForm.name}
                onChange={(e) => setAuthForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email"
              value={authForm.email}
              onChange={(e) => setAuthForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
            {authError && <p className="auth-error">{authError}</p>}
            <button type="submit" className="btn-primary btn-auth">
              {authMode === 'login' ? 'Login →' : 'Create Account →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Main app ──────────────────────────────────────────────────────────────
  return (
    <div className="app">
      <Toaster position="top-right" />

      {/* Header */}
      <header className="app-header">
        <div className="header-brand">
          <span className="logo-icon">⚡</span>
          <span className="logo-text">Piflow</span>
        </div>
        <SchedulingModeSelector />
        <div className="header-right">
          <button className="btn-add" onClick={() => setShowForm(true)}>
            + New Task
          </button>
          <span className="user-name">{user.name}</span>
          <button className="btn-logout" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {/* Main layout */}
      <main className="app-main">
        <aside className="app-sidebar">
          <HeadView />
        </aside>
        <section className="app-content">
          <QueueView />
        </section>
      </main>

      {/* Custom task form modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <TaskForm onClose={() => setShowForm(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
