import React from 'react';
import { useAuth } from '../App.jsx';
import { LogOut, FlaskConical } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="navbar">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <linearGradient id="indigo-purple-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </svg>

      <div className="nav-brand">
        <FlaskConical size={28} />
        <span>AasaMedChem</span>
      </div>

      <div className="nav-user">
        <div className="nav-user-info">
          <span className="nav-username">{user.name}</span>
          <span className={`nav-role-badge ${user.role.toLowerCase()}`}>
            {user.role === 'ADMIN' ? 'Admin Profile' : 'Seller Agent'}
          </span>
        </div>
        
        <button 
          className="btn btn-secondary" 
          onClick={logout}
          title="Sign out of your account"
          style={{ padding: '0.5rem 0.75rem', borderRadius: '8px' }}
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
