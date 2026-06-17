import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [availabilities, setAvailabilities] = useState([]);
  const [activeTab, setActiveTab] = useState('appointments'); // 'appointments' | 'availability'
  const [loading, setLoading] = useState(true);
  
  // Note-writing state
  const [writingNotesFor, setWritingNotesFor] = useState(null);
  const [notesText, setNotesText] = useState('');

  // Add Availability form state
  const [dayOfWeek, setDayOfWeek] = useState(1); // Monday default
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [availError, setAvailError] = useState('');

  const daysOfWeekNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  const fetchData = async () => {
    setLoading(true);
    try {
      const appts = await api.get('/appointments');
      setAppointments(appts);

      if (user?.profile?.id) {
        const avails = await api.get(`/doctors/${user.profile.id}/availabilities`);
        setAvailabilities(avails);
      }
    } catch (err) {
      console.error('Erreur chargement données médecin:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      fetchData();
    } catch (err) {
      alert(err.message || 'Erreur lors de la mise à jour.');
    }
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!notesText.trim()) return;

    try {
      await api.patch(`/appointments/${writingNotesFor}/notes`, { notes: notesText });
      setWritingNotesFor(null);
      setNotesText('');
      fetchData();
    } catch (err) {
      alert(err.message || 'Erreur d’enregistrement des notes.');
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    setAvailError('');

    try {
      await api.post('/doctors/availabilities', {
        dayOfWeek,
        startTime,
        endTime,
        slotDuration: 30
      });
      setStartTime('09:00');
      setEndTime('17:00');
      fetchData();
    } catch (err) {
      setAvailError(err.message || 'Erreur lors de l’ajout.');
    }
  };

  const handleDeleteAvailability = async (id) => {
    if (!window.confirm('Supprimer cette disponibilité ?')) return;

    try {
      await api.delete(`/doctors/availabilities/${id}`);
      fetchData();
    } catch (err) {
      alert(err.message || 'Erreur de suppression.');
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
    COMPLETED: { text: 'Terminé (Consulté)', class: 'completed' },
  };

  return (
    <div className="container animate-fade">
      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="dashboard-sidebar glass">
          <div className="sidebar-profile">
            <div className="sidebar-avatar" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
              {user?.name.charAt(0)}
            </div>
            <h3>{user?.name}</h3>
            <p>{user?.profile?.specialty} — {user?.profile?.location}</p>
          </div>
          <div className="sidebar-nav">
            <button 
              className={`sidebar-link ${activeTab === 'appointments' ? 'active' : ''}`}
              onClick={() => setActiveTab('appointments')}
            >
              Rendez-vous Patients
            </button>
            <button 
              className={`sidebar-link ${activeTab === 'availability' ? 'active' : ''}`}
              onClick={() => setActiveTab('availability')}
            >
              Gérer Disponibilités
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="dashboard-content">
          {activeTab === 'appointments' && (
            <div className="dashboard-card glass">
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Rendez-vous Patients</h2>

              {loading ? (
                <p>Chargement des rendez-vous...</p>
              ) : appointments.length === 0 ? (
                <div style={{ textalign: 'center', padding: '3rem', border: '1.5px dashed var(--border)', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--text-muted)' }}>Aucun rendez-vous planifié pour le moment.</p>
                </div>
              ) : (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Date & Heure</th>
                        <th>Motif</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((appt) => {
                        const badgeInfo = statusLabels[appt.status] || { text: appt.status, class: '' };
                        return (
                          <tr key={appt.id}>
                            <td style={{ fontWeight: 600 }}>
                              <div>{appt.patientProfile.user.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                Tel: {appt.patientProfile.phoneNumber || 'Non renseigné'}
                              </div>
                            </td>
                            <td style={{ fontSize: '0.875rem' }}>{formatDateTime(appt.dateTime)}</td>
                            <td style={{ fontSize: '0.875rem' }}>{appt.reason || 'Non spécifié'}</td>
                            <td>
                              <span className={`badge ${badgeInfo.class}`}>{badgeInfo.text}</span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                {appt.status === 'PENDING' && (
                                  <>
                                    <button 
                                      className="nav-btn primary" 
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                      onClick={() => handleUpdateStatus(appt.id, 'CONFIRMED')}
                                    >
                                      Confirmer
                                    </button>
                                    <button 
                                      className="nav-btn secondary" 
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                      onClick={() => handleUpdateStatus(appt.id, 'CANCELLED')}
                                    >
                                      Annuler
                                    </button>
                                  </>
                                )}

                                {appt.status === 'CONFIRMED' && (
                                  <>
                                    <button 
                                      className="nav-btn primary" 
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: '#0284c7' }}
                                      onClick={() => {
                                        setWritingNotesFor(appt.id);
                                        setNotesText(appt.notes || '');
                                      }}
                                    >
                                      Clôturer & Notes
                                    </button>
                                    <button 
                                      className="nav-btn secondary" 
                                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                      onClick={() => handleUpdateStatus(appt.id, 'CANCELLED')}
                                    >
                                      Annuler
                                    </button>
                                  </>
                                )}

                                {appt.status === 'COMPLETED' && (
                                  <div style={{ fontSize: '0.8rem', background: '#f8fafc', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', maxWidth: '250px' }}>
                                    <strong>Notes rédigées :</strong> {appt.notes}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'availability' && (
            <div className="dashboard-card glass">
              <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Vos Disponibilités Hebdomadaires</h2>

              <div className="grid-2">
                {/* Form to add availability */}
                <div className="glass-dark" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
                  <h3 style={{ marginBottom: '1rem', fontWeight: 700 }}>Ajouter un créneau</h3>
                  {availError && <div className="alert error">{availError}</div>}
                  
                  <form onSubmit={handleAddAvailability}>
                    <div className="form-group">
                      <label>Jour de la semaine</label>
                      <select 
                        className="form-input" 
                        value={dayOfWeek} 
                        onChange={(e) => setDayOfWeek(parseInt(e.target.value))}
                      >
                        <option value="1">Lundi</option>
                        <option value="2">Mardi</option>
                        <option value="3">Mercredi</option>
                        <option value="4">Jeudi</option>
                        <option value="5">Vendredi</option>
                        <option value="6">Samedi</option>
                        <option value="0">Dimanche</option>
                      </select>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Heure de début</label>
                        <input
                          type="time"
                          className="form-input"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Heure de fin</label>
                        <input
                          type="time"
                          className="form-input"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <button type="submit" className="btn-auth">Enregistrer la disponibilité</button>
                  </form>
                </div>

                {/* List of current availabilities */}
                <div>
                  <h3 style={{ marginBottom: '1rem', fontWeight: 700 }}>Vos créneaux enregistrés</h3>
                  {loading ? (
                    <p>Chargement...</p>
                  ) : availabilities.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>Aucun créneau hebdomadaire configuré. Veuillez en ajouter un à gauche.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {availabilities.map((avail) => (
                        <div 
                          key={avail.id} 
                          className="glass-dark" 
                          style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center', 
                            padding: '1rem', 
                            borderRadius: 'var(--radius-md)',
                            borderLeft: '4px solid var(--primary)'
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: '1rem' }}>{daysOfWeekNames[avail.dayOfWeek]}</strong>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                              De {avail.startTime} à {avail.endTime}
                            </div>
                          </div>
                          <button 
                            className="nav-btn secondary" 
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: '#dc2626' }}
                            onClick={() => handleDeleteAvailability(avail.id)}
                          >
                            Supprimer
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Write Notes Modal */}
      {writingNotesFor && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-scale">
            <div className="modal-header">
              <h2>Rédiger les notes de consultation</h2>
              <button className="modal-close" onClick={() => setWritingNotesFor(null)}>&times;</button>
            </div>

            <form onSubmit={handleSaveNotes}>
              <div className="form-group">
                <label>Résumé de la consultation et prescription</label>
                <textarea
                  className="form-input"
                  style={{ height: '150px', resize: 'none' }}
                  placeholder="Saisissez ici le compte-rendu médical ou les recommandations de traitement..."
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="nav-btn outline" style={{ flex: 1 }} onClick={() => setWritingNotesFor(null)}>
                  Annuler
                </button>
                <button type="submit" className="nav-btn primary" style={{ flex: 1 }}>
                  Enregistrer & Terminer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
