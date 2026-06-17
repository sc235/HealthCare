import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function PatientDashboard({ setCurrentView }) {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAppointments = async () => {
    try {
      const data = await api.get('/appointments');
      setAppointments(data);
    } catch (err) {
      setError('Impossible de récupérer vos rendez-vous.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Voulez-vous vraiment annuler ce rendez-vous ?')) return;

    try {
      await api.patch(`/appointments/${id}/status`, { status: 'CANCELLED' });
      fetchAppointments();
    } catch (err) {
      alert(err.message || 'Impossible d’annuler.');
    }
  };

  const formatDateTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const statusLabels = {
    PENDING: { text: 'En attente', class: 'pending' },
    CONFIRMED: { text: 'Confirmé', class: 'confirmed' },
    CANCELLED: { text: 'Annulé', class: 'cancelled' },
    COMPLETED: { text: 'Terminé', class: 'completed' },
  };

  const total = appointments.length;
  const pending = appointments.filter(a => a.status === 'PENDING').length;
  const completed = appointments.filter(a => a.status === 'COMPLETED').length;

  return (
    <div className="container animate-fade">
      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="dashboard-sidebar glass">
          <div className="sidebar-profile">
            <div className="sidebar-avatar">
              {user?.name.charAt(0)}
            </div>
            <h3>{user?.name}</h3>
            <p>{user?.email}</p>
          </div>
          <div className="sidebar-nav">
            <button className="sidebar-link active">
              Mes Rendez-vous
            </button>
            <button className="sidebar-link" onClick={() => setCurrentView('home')}>
              Prendre un rendez-vous
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="dashboard-content">
          <div className="dashboard-card glass">
            <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Mon Tableau de Bord Patient</h2>

            {error && <div className="alert error">{error}</div>}

            {/* KPI Cards */}
            <div className="stats-grid" style={{ marginBottom: '2rem' }}>
              <div className="stat-card glass-dark">
                <div className="stat-icon teal">📅</div>
                <div>
                  <div className="stat-value">{total}</div>
                  <div className="stat-label">Total RDV</div>
                </div>
              </div>
              <div className="stat-card glass-dark">
                <div className="stat-icon orange">⏳</div>
                <div>
                  <div className="stat-value">{pending}</div>
                  <div className="stat-label">En attente</div>
                </div>
              </div>
              <div className="stat-card glass-dark">
                <div className="stat-icon teal" style={{ background: '#e0f2fe', color: '#0284c7' }}>✅</div>
                <div>
                  <div className="stat-value">{completed}</div>
                  <div className="stat-label">Consultations</div>
                </div>
              </div>
            </div>

            {/* Appointments List */}
            <h3 style={{ marginBottom: '1rem', fontWeight: 700 }}>Historique et Réservations</h3>
            {loading ? (
              <p>Chargement des rendez-vous...</p>
            ) : appointments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', border: '1.5px dashed var(--border)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Vous n'avez pas encore réservé de rendez-vous.</p>
                <button className="nav-btn primary" onClick={() => setCurrentView('home')}>Prendre un rendez-vous</button>
              </div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Médecin</th>
                      <th>Spécialité & Lieu</th>
                      <th>Date & Heure</th>
                      <th>Motif</th>
                      <th>Statut</th>
                      <th>Actions & Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const badgeInfo = statusLabels[appt.status] || { text: appt.status, class: '' };
                      return (
                        <tr key={appt.id}>
                          <td style={{ fontWeight: 600 }}>{appt.doctorProfile.user.name}</td>
                          <td>
                            <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{appt.doctorProfile.specialty}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{appt.doctorProfile.location}</div>
                          </td>
                          <td style={{ fontSize: '0.875rem' }}>{formatDateTime(appt.dateTime)}</td>
                          <td style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{appt.reason || 'Non spécifié'}</td>
                          <td>
                            <span className={`badge ${badgeInfo.class}`}>{badgeInfo.text}</span>
                          </td>
                          <td>
                            {(appt.status === 'PENDING' || appt.status === 'CONFIRMED') && (
                              <button 
                                className="nav-btn secondary" 
                                style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
                                onClick={() => handleCancel(appt.id)}
                              >
                                Annuler
                              </button>
                            )}
                            
                            {appt.status === 'COMPLETED' && (
                              <div style={{
                                fontSize: '0.8rem',
                                background: '#f0f9ff',
                                border: '1px solid #bae6fd',
                                padding: '0.5rem',
                                borderRadius: 'var(--radius-sm)',
                                maxWidth: '250px'
                              }}>
                                <strong style={{ color: '#0369a1', display: 'block', marginBottom: '0.2rem' }}>Notes du médecin :</strong>
                                {appt.notes || 'Aucun compte-rendu saisi.'}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
