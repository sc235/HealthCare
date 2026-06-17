import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';

function MainApp() {
  const [currentView, setCurrentView] = useState('home');
  const { loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontFamily: 'var(--font-family)',
        color: 'var(--text-muted)'
      }}>
        <h2>Chargement de SunuSanté...</h2>
      </div>
    );
  }

  return (
    <>
      <Navbar currentView={currentView} setCurrentView={setCurrentView} />
      <main>
        {currentView === 'home' && <Home setCurrentView={setCurrentView} />}
        {currentView === 'login' && <Login setCurrentView={setCurrentView} />}
        {currentView === 'register' && <Register setCurrentView={setCurrentView} />}
        {currentView === 'patient-dashboard' && <PatientDashboard setCurrentView={setCurrentView} />}
        {currentView === 'doctor-dashboard' && <DoctorDashboard />}
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
