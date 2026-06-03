import React, { useState } from 'react';
import { useAuth } from '../App.jsx';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, Lock, Mail, Loader2 } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, showToast } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please enter both email and password.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to authenticate.');
      }

      login(data.token, data.user);
      
      if (data.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/seller');
      }
    } catch (error) {
      showToast(error.message || 'Network error occurred.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (role) => {
    if (role === 'ADMIN') {
      setEmail('admin@aasamedchem.com');
      setPassword('admin123');
    } else {
      setEmail('seller@aasamedchem.com');
      setPassword('seller123');
    }
    showToast(`Credentials filled for ${role}. Click Sign In!`, 'success');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <svg width="0" height="0" style={{ position: 'absolute' }}>
          <linearGradient id="indigo-purple-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </svg>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
          <div style={{ 
            background: 'rgba(99, 102, 241, 0.1)', 
            padding: '1rem', 
            borderRadius: '50%',
            border: '1px solid rgba(99, 102, 241, 0.2)'
          }}>
            <FlaskConical size={48} style={{ stroke: 'url(#indigo-purple-grad)' }} />
          </div>
        </div>

        <h1 className="auth-title">AasaMedChem</h1>
        <p className="auth-subtitle">Inventory & Order Management System</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)' 
                }} 
              />
              <input
                id="email"
                type="email"
                className="input-control"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '2.5rem', width: '100%' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)' 
                }} 
              />
              <input
                id="password"
                type="password"
                className="input-control"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '2.5rem', width: '100%' }}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem', height: '45px' }}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        <div className="auth-demo-box">
          <div className="auth-demo-title">Test Accounts (Quick Access)</div>
          <div className="auth-demo-credential">
            <span>Admin Agent:</span>
            <code onClick={() => handleQuickFill('ADMIN')}>Quick Log In (Admin)</code>
          </div>
          <div className="auth-demo-credential">
            <span>Seller Agent:</span>
            <code onClick={() => handleQuickFill('SELLER')}>Quick Log In (Seller)</code>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
