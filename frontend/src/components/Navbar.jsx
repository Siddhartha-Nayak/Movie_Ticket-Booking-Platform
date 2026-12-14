import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Clapperboard, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useTheme } from '../context/ThemeContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cities, selectedCityId, selectCity } = useCity();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Clapperboard size={15} strokeWidth={1.75} />
            </span>
            <span className="brand-title">CineVault</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Now showing
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/bookings"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My bookings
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
        </div>

        <div className="nav-right">
          {cities.length > 0 && (
            <select
              aria-label="City"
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

          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun size={16} strokeWidth={1.5} />
            ) : (
              <Moon size={16} strokeWidth={1.5} />
            )}
          </button>

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                {user.name.split(' ')[0]}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                <LogOut size={15} strokeWidth={1.5} />
                Sign out
              </button>
            </div>
          ) : (
            <Link to="/auth" className="quiet-link">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
