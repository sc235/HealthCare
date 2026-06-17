import React from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar({ currentView, setCurrentView }) {
  const { user, logout } = useAuth();

  return (
    <header className="glass">
      <nav className="navbar">
        <a href="#" className="logo" onClick={(e) => { e.preventDefault(); setCurrentView('home'); }}>
          Sunu<span>Santé</span>
        </a>

        <div className="nav-user">
          {user ? (
            <>
              <span className="user-badge">{user.role === 'PATIENT' ? 'Patient' : 'Médecin'}</span>
              <span style={{ fontWeight: 600 }}>{user.name}</span>
              
              <button className="nav-btn outline" onClick={() => {
                setCurrentView(user.role === 'PATIENT' ? 'patient-dashboard' : 'doctor-dashboard');
              }}>
                Tableau de bord
              </button>

              <button className="nav-btn secondary" onClick={() => {
                logout();
                setCurrentView('home');
              }}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <button className="nav-btn outline" onClick={() => setCurrentView('login')}>
                Se connecter
              </button>
              <button className="nav-btn primary" onClick={() => setCurrentView('register')}>
                S'inscrire
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
