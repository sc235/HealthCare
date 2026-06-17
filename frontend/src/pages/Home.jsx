import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function Home({ setCurrentView }) {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [specialty, setSpecialty] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  
  // Booking form states
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  const specialties = ['Généraliste', 'Pédiatre', 'Cardiologue', 'Gynécologue', 'Dentiste'];
  const locations = ['Dakar', 'Plateau, Dakar', 'Mermoz, Dakar', 'Fann, Dakar', 'Almadies, Dakar', 'Parcelles Assainies, Dakar'];

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      let query = '';
      const params = [];
      if (specialty) params.push(`specialty=${encodeURIComponent(specialty)}`);
      if (location) params.push(`location=${encodeURIComponent(location)}`);
      if (params.length > 0) query = `?${params.join('&')}`;

      const data = await api.get(`/doctors${query}`);
      setDoctors(data);
    } catch (err) {
      console.error('Erreur chargement médecins:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, [specialty, location]);

  const handleOpenBooking = (doc) => {
    if (!user) {
      setCurrentView('login');
      return;
    }
    if (user.role !== 'PATIENT') {
      alert('Seuls les patients inscrits peuvent réserver un rendez-vous.');
      return;
    }
    setSelectedDoctor(doc);
    setBookingModalOpen(true);
    setSelectedDate('');
    setSelectedSlot('');
    setReason('');
    setAvailableSlots([]);
    setBookingError('');
    setBookingSuccess('');
  };

  // Generate slots for the selected date based on doctor's weekly availability
  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return;

    const dateObj = new Date(selectedDate);
    const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 1 = Monday, etc.

    // Find matching availability
    const availabilities = selectedDoctor.availabilities.filter(
      (a) => a.dayOfWeek === dayOfWeek
    );

    const slots = [];
    availabilities.forEach((avail) => {
      let current = parseTime(avail.startTime);
      const end = parseTime(avail.endTime);
      const duration = avail.slotDuration || 30;

      while (current + duration <= end) {
        const slotTimeStr = formatTime(current);
        
        // Check if doctor already has an appointment at this exact date & time
        const isBooked = selectedDoctor.appointments?.some(
          (appt) => {
            const apptDate = new Date(appt.dateTime);
            // Compare date and hour (adjusting for timezones/string comparison)
            const apptDateOnly = apptDate.toISOString().split('T')[0];
            const apptTimeOnly = apptDate.toISOString().split('T')[1].substring(0, 5);
            return apptDateOnly === selectedDate && apptTimeOnly === slotTimeStr && appt.status !== 'CANCELLED';
          }
        );

        slots.push({
          time: slotTimeStr,
          booked: isBooked,
        });

        current += duration;
      }
    });

    setAvailableSlots(slots);
  }, [selectedDate, selectedDoctor]);

  const parseTime = (timeStr) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  const formatTime = (minutes) => {
    const h = Math.floor(minutes / 60).toString().padStart(2, '0');
    const m = (minutes % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedSlot) {
      setBookingError('Veuillez sélectionner un jour et un créneau horaire.');
      return;
    }

    try {
      const dateTimeStr = `${selectedDate}T${selectedSlot}:00.000Z`;
      await api.post('/appointments', {
        doctorProfileId: selectedDoctor.id,
        dateTime: new Date(dateTimeStr).toISOString(),
        reason,
      });

      setBookingSuccess('Votre rendez-vous a été réservé avec succès ! En attente de confirmation.');
      setBookingError('');
      
      // Refresh doctors data to mark slot as booked
      fetchDoctors();
      
      setTimeout(() => {
        setBookingModalOpen(false);
        setCurrentView('patient-dashboard');
      }, 2000);
    } catch (error) {
      setBookingError(error.message || 'Impossible de réserver ce rendez-vous.');
    }
  };

  // Helper to generate the next 7 days options for the input date
  const getNext7Days = () => {
    const dates = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = (d.getMonth() + 1).toString().padStart(2, '0');
      const dd = d.getDate().toString().padStart(2, '0');
      const dayName = d.toLocaleDateString('fr-FR', { weekday: 'long' });
      dates.push({
        value: `${yyyy}-${mm}-${dd}`,
        label: `${dayName} ${dd}/${mm}`,
      });
    }
    return dates;
  };

  return (
    <div className="animate-fade">
      {/* Hero Section */}
      <section className="hero grid-2">
        <div className="hero-content">
          <h1 className="hero-title">
            Prenez rendez-vous avec un <span>Médecin au Sénégal</span>
          </h1>
          <p className="hero-subtitle">
            SunuSanté simplifie l'accès aux soins à Dakar et partout au Sénégal. Trouvez votre médecin généraliste ou spécialiste et réservez en ligne 24h/24.
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="nav-btn primary" onClick={() => {
              const el = document.getElementById('directory');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}>
              Trouver un médecin
            </button>
            {!user && (
              <button className="nav-btn outline" onClick={() => setCurrentView('register')}>
                S'inscrire gratuitement
              </button>
            )}
          </div>
        </div>
        <div className="hero-image-container">
          <div style={{
            width: '100%',
            maxWidth: '450px',
            height: '320px',
            background: 'linear-gradient(135deg, #0d9488 0%, #2dd4bf 100%)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-xl)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            color: 'white',
            padding: '2rem',
            textAlign: 'center'
          }}>
            <span style={{ fontSize: '4rem' }}>🏥</span>
            <h3 style={{ marginTop: '1rem', fontSize: '1.5rem', fontWeight: 800 }}>SunuSanté MVP</h3>
            <p style={{ opacity: 0.9, fontSize: '0.9rem', marginTop: '0.5rem' }}>Simplifier l'accès à la santé à Dakar</p>
          </div>
        </div>
      </section>

      {/* Directory Section */}
      <div className="container" id="directory">
        {/* Search */}
        <div className="search-container">
          <div className="search-box glass">
            <div className="search-input-group">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
                <option value="">Toutes les spécialités</option>
                {specialties.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>

            <div className="search-input-group">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <select value={location} onChange={(e) => setLocation(e.target.value)}>
                <option value="">Toutes les localisations</option>
                {locations.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
            
            {(specialty || location) && (
              <button className="nav-btn outline" onClick={() => { setSpecialty(''); setLocation(''); }}>
                Réinitialiser
              </button>
            )}
          </div>
        </div>

        {/* Doctor Directory Grid */}
        <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Médecins disponibles</h2>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: 'var(--text-muted)' }}>Chargement des praticiens...</p>
          </div>
        ) : doctors.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem' }} className="glass">
            <p style={{ color: 'var(--text-muted)' }}>Aucun médecin ne correspond à vos critères de recherche.</p>
          </div>
        ) : (
          <div className="grid-3">
            {doctors.map((doc) => (
              <div key={doc.id} className="doc-card glass">
                <div>
                  <div className="doc-header">
                    <div className="doc-avatar">
                      {doc.user.name.charAt(4) === '.' ? doc.user.name.split(' ')[1]?.charAt(0) : doc.user.name.charAt(4) || 'D'}
                    </div>
                    <div className="doc-info">
                      <h3>{doc.user.name}</h3>
                      <span className="doc-specialty">{doc.specialty}</span>
                      <div className="doc-location">
                        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        </svg>
                        {doc.location}
                      </div>
                    </div>
                  </div>
                  <p className="doc-bio">{doc.bio || 'Aucune biographie fournie.'}</p>
                </div>
                <div className="doc-footer">
                  <span className="doc-phone">{doc.phoneNumber || 'Téléphone non indiqué'}</span>
                  <button className="btn-book" onClick={() => handleOpenBooking(doc)}>
                    Réserver
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {bookingModalOpen && selectedDoctor && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-scale">
            <div className="modal-header">
              <h2>Réserver un rendez-vous</h2>
              <button className="modal-close" onClick={() => setBookingModalOpen(false)}>&times;</button>
            </div>

            {bookingError && <div className="alert error">{bookingError}</div>}
            {bookingSuccess && <div className="alert success">{bookingSuccess}</div>}

            <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
              <h3 style={{ color: 'var(--primary)' }}>{selectedDoctor.user.name}</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{selectedDoctor.specialty} — {selectedDoctor.location}</p>
            </div>

            <div className="form-group">
              <label>1. Choisir un jour disponible</label>
              <select 
                className="form-input" 
                value={selectedDate} 
                onChange={(e) => { setSelectedDate(e.target.value); setSelectedSlot(''); }}
              >
                <option value="">Sélectionnez un jour</option>
                {getNext7Days().map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>

            {selectedDate && (
              <div className="form-group">
                <label>2. Choisir un créneau horaire</label>
                {availableSlots.length === 0 ? (
                  <p style={{ fontSize: '0.875rem', color: 'var(--secondary)', fontWeight: 600 }}>
                    Le médecin n'a pas de disponibilités prévues ce jour.
                  </p>
                ) : (
                  <div className="slots-grid">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.time}
                        className={`slot-btn ${selectedSlot === slot.time ? 'active' : ''}`}
                        disabled={slot.booked}
                        onClick={() => setSelectedSlot(slot.time)}
                      >
                        {slot.time} {slot.booked ? '(Occupé)' : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="form-group">
              <label>3. Motif de la consultation (Optionnel)</label>
              <textarea
                className="form-input"
                style={{ height: '80px', resize: 'none' }}
                placeholder="Ex: Consultation de contrôle, fièvre, douleurs..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <button 
              className="btn-auth" 
              style={{ width: '100%', marginTop: '1rem' }}
              onClick={handleConfirmBooking}
              disabled={!selectedDate || !selectedSlot}
            >
              Confirmer la réservation
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
