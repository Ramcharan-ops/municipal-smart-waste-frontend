import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', fullName: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (register) await api('/auth/register', { method: 'POST', body: form });
      const { username, password } = form;
      onLogin(await api('/auth/login', { method: 'POST', body: { username, password } }));
    } catch (err) {
      setMessage(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <section className="hero">
        <div className="brand"><span className="logo">♻</span> EcoClean</div>
        <h1>Collect bins when they are full, not when the calendar says so.</h1>
        <p>Live fill levels, automatic pickup tasks and optimised driver routes.</p>
      </section>
      <form onSubmit={submit}>
        <h2>{register ? 'Create citizen account' : 'Sign in'}</h2>
        {register && (
          <label>Full name<input value={form.fullName} onChange={set('fullName')} required /></label>
        )}
        <label>Username<input value={form.username} onChange={set('username')} minLength="3" required /></label>
        <label>Password
          <input type="password" value={form.password} onChange={set('password')} minLength="6" required />
        </label>
        {message && <div className="alert bad">{message}</div>}
        <button className="primary" disabled={busy}>{register ? 'Register' : 'Sign in'}</button>
        <button type="button" className="link" onClick={() => { setRegister(!register); setMessage(''); }}>
          {register ? 'I already have an account' : 'New citizen? Register'}
        </button>
        {!register && <p className="hint">Demo: admin / admin123 · driver1 / driver123 · user1 / user123</p>}
      </form>
    </div>
  );
}
