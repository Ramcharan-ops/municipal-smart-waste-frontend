export default function Layout({ user, onLogout, title, tabs, tab, onTab, live, children }) {
  const { error, notice, clearNotice } = live;
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="logo">♻</span> EcoClean</div>
        <nav>
          {tabs.map((t) => (
            <button key={t} className={t === tab ? 'active' : ''} onClick={() => onTab(t)}>{t}</button>
          ))}
        </nav>
        <div className="who">
          <strong>{user.fullName}</strong>
          <small>{user.role}</small>
          <button onClick={onLogout}>Sign out</button>
        </div>
      </aside>
      <main>
        <header>
          <h1>{title}</h1>
          <span className="live">● Live, refreshes every 5 s</span>
        </header>
        {error && <div className="alert bad">{error}</div>}
        {notice && (
          <div className={`alert ${notice.ok ? 'good' : 'bad'}`} onClick={clearNotice}>
            {notice.text} <span>✕</span>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
