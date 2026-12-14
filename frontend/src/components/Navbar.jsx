import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Clapperboard, LogOut, ShieldCheck, Ticket, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { IS_MOCK_API } from '../api/endpoints';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cities, selectedCityId, selectCity } = useCity();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Clapperboard size={19} />
          </span>
          <span className="brand-title">CineVault</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Now Showing
          </NavLink>
          {isAuthenticated && (
            <NavLink
              to="/bookings"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              My Bookings
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-right">
          {cities.length > 0 && (
            <select
              aria-label="Select City"
              className="city-select"
              value={selectedCityId || ''}
              onChange={(e) => selectCity(e.target.value)}
            >
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          )}

          {IS_MOCK_API && (
            <span className="mode-pill" title="Using built-in mock API until Spring Boot backend is connected">
              Mock API
            </span>
          )}

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="chip" style={{ padding: '6px 12px' }}>
                {isAdmin ? <ShieldCheck size={14} color="#e2b45a" /> : <User size={14} />}
                <span>{user.name.split(' ')[0]}</span>
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
                title="Sign out"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">
              <Ticket size={14} />
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
