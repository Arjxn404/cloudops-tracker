import { NavLink, useLocation } from 'react-router-dom';

const linkClass = (active) => (active ? 'nav-link active' : 'nav-link');

// Navigation links. `onNavigate` lets the mobile layout close the menu after a click.
export default function Sidebar({ onNavigate }) {
  const { pathname } = useLocation();
  // "Tasks" stays highlighted on /tasks and /tasks/:id, but not on /tasks/new.
  const onTasks = pathname.startsWith('/tasks') && pathname !== '/tasks/new';

  return (
    <nav className="sidebar-nav" aria-label="Main">
      <NavLink to="/" end className={({ isActive }) => linkClass(isActive)} onClick={onNavigate}>
        <span aria-hidden="true">▦</span> Dashboard
      </NavLink>
      <NavLink to="/tasks" className={() => linkClass(onTasks)} onClick={onNavigate}>
        <span aria-hidden="true">☰</span> Tasks
      </NavLink>
      <NavLink to="/tasks/new" className={({ isActive }) => linkClass(isActive)} onClick={onNavigate}>
        <span aria-hidden="true">＋</span> New task
      </NavLink>
    </nav>
  );
}
