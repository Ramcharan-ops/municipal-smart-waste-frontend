const KEY = 'ecoclean-session';

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
}

export async function api(path, { method = 'GET', body } = {}) {
  const session = loadSession();
  const headers = { 'Content-Type': 'application/json' };
  // Login and register must not carry an old token.
  const isPublic = path === '/auth/login' || path === '/auth/register';
  if (session?.token && !isPublic) headers.Authorization = `Bearer ${session.token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && !isPublic) {
    saveSession(null);
    window.location.reload();
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data;
}
