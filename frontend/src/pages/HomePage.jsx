import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Film, Search } from 'lucide-react';
import { api } from '../api/endpoints';
import { useCity } from '../context/CityContext';
import { formatDuration } from '../utils/formatters';

const GENRES = ['ALL', 'Sci-Fi', 'Action', 'Thriller', 'Drama', 'Animation'];
const LANGUAGES = ['ALL', 'English', 'Telugu', 'Hindi', 'Tamil'];

export function HomePage() {
  const { selectedCityId, selectedCity } = useCity();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('ALL');
  const [language, setLanguage] = useState('ALL');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMovies({
        cityId: selectedCityId,
        genre: genre === 'ALL' ? undefined : genre,
        language: language === 'ALL' ? undefined : language,
        q: query.trim() || undefined,
      })
      .then((list) => {
        if (active) setMovies(list);
      })
      .catch(() => {
        if (active) setMovies([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCityId, genre, language, query]);

  const featured = useMemo(() => movies[0] || null, [movies]);

  return (
    <main className="container page-shell">
      {featured && (
        <section className="hero-split" aria-label="Featured screening">
          <div className="hero-copy">
            <div className="hero-meta-line">
              {selectedCity ? `${selectedCity.name} · ` : ''}
              {featured.language} · {formatDuration(featured.durationMins)} · {featured.rating}
            </div>
            <h1 className="hero-title">{featured.title}</h1>
            <p className="hero-desc">{featured.description}</p>
            <div className="hero-actions">
              <Link to={`/movies/${featured.id}`} className="btn btn-primary btn-lg">
                Pick showtime
              </Link>
              <a href="#now-showing" className="btn btn-secondary btn-lg">
                Browse all listings
              </a>
            </div>
          </div>

          <div className="hero-media">
            <img
              src="/hero-auditorium.jpg"
              alt="Monochrome cinema auditorium interior"
              className="hero-media-img"
              fetchPriority="high"
            />
          </div>
        </section>
      )}

      <section id="now-showing">
        <div className="section-header">
          <h2 className="section-title">
            Now showing{selectedCity ? ` in ${selectedCity.name}` : ''}
          </h2>
          <span className="section-meta">
            {movies.length} {movies.length === 1 ? 'title' : 'titles'}
          </span>
        </div>

        <div className="filter-bar">
          <div className="search-wrap">
            <Search size={16} strokeWidth={1.5} className="search-icon" />
            <input
              type="search"
              className="input search-input"
              placeholder="Search movies"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="tab-group" role="group" aria-label="Filter by genre">
            {GENRES.map((g) => (
              <button
                key={g}
                type="button"
                className={`tab-btn ${genre === g ? 'active' : ''}`}
                onClick={() => setGenre(g)}
              >
                {g === 'ALL' ? 'All genres' : g}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by language"
            className="select"
            style={{ width: 'auto', minWidth: 140 }}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang === 'ALL' ? 'All languages' : lang}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)' }}>Loading listings...</p>
        ) : movies.length === 0 ? (
          <div className="surface-card" style={{ padding: 32, textAlign: 'center' }}>
            <Film size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
            <h3 style={{ fontWeight: 500, margin: '12px 0 4px' }}>No matching movies</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 14 }}>
              Clear your filters or switch cities in the top bar.
            </p>
          </div>
        ) : (
          <div className="movie-grid">
            {movies.map((movie, idx) => (
              <Link key={movie.id} to={`/movies/${movie.id}`} className="movie-card">
                <div className="movie-card-top">
                  <span className="movie-card-index">
                    {String(idx + 1).padStart(2, '0')} · {movie.rating}
                  </span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {movie.language} · {formatDuration(movie.durationMins)}
                  </span>
                </div>

                <h3 className="movie-card-title">{movie.title}</h3>
                <p className="movie-card-desc">{movie.description}</p>

                <div className="movie-card-footer">
                  <span>{movie.genre}</span>
                  <span className="movie-card-cta">
                    Showtimes
                    <ArrowRight size={15} strokeWidth={1.75} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
