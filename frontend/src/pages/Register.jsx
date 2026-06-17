import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function Register({ setCurrentView }) {
  const { register } = useAuth();
  
  // Base fields
  const [role, setRole] = useState('PATIENT');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  // Doctor fields
  const [specialty, setSpecialty] = useState('Généraliste');
  const [location, setLocation] = useState('Plateau, Dakar');
  const [bio, setBio] = useState('');

  // Status states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const specialties = ['Généraliste', 'Pédiatre', 'Cardiologue', 'Gynécologue', 'Dentiste'];
  const locations = ['Plateau, Dakar', 'Mermoz, Dakar', 'Fann, Dakar', 'Almadies, Dakar', 'Mermoz, Dakar', 'Parcelles Assainies, Dakar'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name || !email || !password || !phoneNumber) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    const payload = {
      role,
      name,
      email,
      password,
      phoneNumber,
    };

    if (role === 'DOCTOR') {
      payload.specialty = specialty;
      payload.location = location;
      payload.bio = bio;
    }

    setLoading(true);
    try {
      await register(payload);
      setSuccess('Compte créé avec succès ! Redirection vers la page de connexion.');
      setTimeout(() => {
        setCurrentView('login');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Une erreur est survenue lors de la création du compte.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper animate-fade">
      <div className="auth-card glass" style={{ maxWidth: '600px' }}>
        <h2 className="auth-title">Inscription</h2>
        <p className="auth-subtitle">Créez votre compte SunuSanté</p>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <div className="role-selector">
          <div 
            className={`role-option ${role === 'PATIENT' ? 'active' : ''}`}
            onClick={() => setRole('PATIENT')}
          >
            Je suis Patient
          </div>
          <div 
            className={`role-option ${role === 'DOCTOR' ? 'active' : ''}`}
            onClick={() => setRole('DOCTOR')}
          >
            Je suis Médecin
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Nom complet</label>
              <input
                id="name"
                type="text"
                className="form-input"
                placeholder="Ex: Moussa Diop"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Adresse Email</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="Ex: m.diop@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">Mot de passe</label>
              <input
                id="password"
                type="password"
                className="form-input"
                placeholder="Min. 6 caractères"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Numéro de téléphone</label>
              <input
                id="phone"
                type="tel"
                className="form-input"
                placeholder="Ex: +221 77 123 45 67"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
            </div>
          </div>

          {role === 'DOCTOR' && (
            <div className="animate-fade" style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem', marginTop: '0.5rem' }}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="specialty">Spécialité</label>
                  <select
                    id="specialty"
                    className="form-input"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                  >
                    {specialties.map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="location">Localisation (Quartier à Dakar)</label>
                  <select
                    id="location"
                    className="form-input"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    {locations.map(loc => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="bio">Biographie / Description</label>
                <textarea
                  id="bio"
                  className="form-input"
                  style={{ height: '80px', resize: 'none' }}
                  placeholder="Présentez-vous brièvement à vos patients..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            </div>
          )}

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'Inscription...' : 'S\'inscrire'}
          </button>
        </form>

        <p className="auth-switch">
          Déjà un compte ?{' '}
          <a href="#" onClick={(e) => { e.preventDefault(); setCurrentView('login'); }}>
            Se connecter
          </a>
        </p>
      </div>
    </div>
  );
}
