import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { isLoggedIn, LOGGED_OUT } from './api';
import { CycleFormPage } from './pages/CycleFormPage';
import { CyclePage } from './pages/CyclePage';
import { CyclesPage } from './pages/CyclesPage';
import { ExercisePage } from './pages/ExercisePage';
import { ExercisesPage } from './pages/ExercisesPage';
import { LoginPage } from './pages/LoginPage';
import { SessionPage } from './pages/SessionPage';
import { SettingsPage } from './pages/SettingsPage';
import './styles.css';

function App() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);

  useEffect(() => {
    const onLogout = () => setLoggedIn(false);
    window.addEventListener(LOGGED_OUT, onLogout);
    return () => window.removeEventListener(LOGGED_OUT, onLogout);
  }, []);

  if (!loggedIn) return <LoginPage onLogin={() => setLoggedIn(true)} />;

  return (
    <HashRouter>
      <main>
        <Routes>
          <Route path="/" element={<CyclesPage />} />
          <Route path="/cycles/new" element={<CycleFormPage />} />
          <Route path="/cycles/:id" element={<CyclePage />} />
          <Route path="/cycles/:id/edit" element={<CycleFormPage />} />
          <Route path="/sessions/:id" element={<SessionPage />} />
          <Route path="/exercises" element={<ExercisesPage />} />
          <Route path="/exercises/:id" element={<ExercisePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="tabs">
        <NavLink to="/" end>Training</NavLink>
        <NavLink to="/exercises">Exercises</NavLink>
        <NavLink to="/settings">Settings</NavLink>
      </nav>
    </HashRouter>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
