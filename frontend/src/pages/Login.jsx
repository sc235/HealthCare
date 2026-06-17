import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function Login({ setCurrentView }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Veuillez remplir tous les champs.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'PATIENT') {
        setCurrentView('patient-dashboard');
      } else {
        setCurrentView('doctor-dashboard');
      }
    } catch (err) {
      setError(err.message || 'Identifiants invalides.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper animate-fade">
      <div className="auth-card glass">
        <h2 className="auth-title">Connexion</h2>
        <p className="auth-subtitle">Accédez à votre espace SunuSanté</p>

        {error && <div className="alert error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Adresse Email</label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@sante.sn ou medecin@sante.sn"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Mot de passe</label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        <p className="auth-switch">
          Nouveau sur SunuSanté ?{' '}
          <a href="#" onClick={(e) => { e.preventDefault(); setCurrentView('register'); }}>
            Créer un compte
          </a>
        </p>
      </div>
    </div>
  );
}
