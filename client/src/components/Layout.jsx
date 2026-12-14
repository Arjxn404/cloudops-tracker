import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';

// Page frame: sidebar on the left, the current page (<Outlet />) on the right.
// Under 768px the sidebar becomes a top bar with a menu button (see global.css).
export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-header">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark" aria-hidden="true">☁</span>
            CloudOps Tracker
          </Link>
          <button
            type="button"
            className="menu-button"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <div id="main-navigation" className="sidebar-body">
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
