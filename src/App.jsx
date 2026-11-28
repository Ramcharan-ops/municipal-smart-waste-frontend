import { useState } from 'react';
import { loadSession, saveSession } from './api.js';
import Login from './pages/Login.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import DriverDashboard from './pages/DriverDashboard.jsx';
import UserDashboard from './pages/UserDashboard.jsx';

const DASHBOARDS = { ADMIN: AdminDashboard, DRIVER: DriverDashboard, USER: UserDashboard };

export default function App() {
  const [session, setSession] = useState(loadSession);

  const signIn = (s) => {
    saveSession(s);
    setSession(s);
  };

  if (!session) return <Login onLogin={signIn} />;
  const Dashboard = DASHBOARDS[session.user.role];
  return <Dashboard user={session.user} onLogout={() => signIn(null)} />;
}
