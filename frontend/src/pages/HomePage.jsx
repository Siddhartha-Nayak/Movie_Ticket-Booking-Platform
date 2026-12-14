import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Film, Search, Sparkles, Star } from 'lucide-react';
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
        <section className="hero-banner">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} />
              Featured Premiere {selectedCity ? `• ${selectedCity.name}` : ''}
            </div>
            <h1 className="hero-title">{featured.title}</h1>
            <p className="hero-desc">{featured.description}</p>
            <div className="hero-meta">
              <span className="chip chip-gold">
                <Star size={13} /> {featured.imdbScore || '8.4'}
              </span>
              <span className="chip">{featured.genre}</span>
              <span className="chip">{featured.language}</span>
              <span className="chip">
                <Clock size={13} /> {formatDuration(featured.durationMins)}
              </span>
              <span className="chip">{featured.rating}</span>
            </div>
            <Link to={`/movies/${featured.id}`} className="btn btn-primary">
              Book Tickets
            </Link>
          </div>

          <div
            className="poster-art"
            style={{
              background: featured.posterAccent || 'linear-gradient(155deg, #1b2845, #c58940)',
              borderRadius: 18,
              border: '1px solid var(--border-gold)',
              minHeight: 240,
            }}
          >
            <div className="poster-top">
              <span className="chip chip-gold mono">{featured.rating}</span>
              <span className="chip mono">{featured.language}</span>
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--gold-bright)', marginBottom: 4 }}>
                NOW IN LASER DOLBY & IMAX
              </div>
              <h2 className="poster-title-overlay">{featured.title}</h2>
            </div>
          </div>
        </section>
      )}

      <section>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 16,
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.7rem',
              margin: 0,
            }}
          >
            Now Showing {selectedCity ? `in ${selectedCity.name}` : ''}
          </h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
            {movies.length} title{movies.length === 1 ? '' : 's'} available
          </span>
        </div>

        <div className="filter-bar">
          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="input search-input"
              placeholder="Search movies, genres, languages..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="pill-group" role="group" aria-label="Filter by genre">
            {GENRES.map((g) => (
              <button
                key={g}
                type="button"
                className={`filter-pill ${genre === g ? 'active' : ''}`}
                onClick={() => setGenre(g)}
              >
                {g === 'ALL' ? 'All Genres' : g}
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
                {lang === 'ALL' ? 'All Languages' : lang}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'var(--ink-secondary)' }}>Loading showtimes catalog...</p>
        ) : movies.length === 0 ? (
          <div className="surface-card" style={{ padding: 36, textAlign: 'center' }}>
            <Film size={28} color="#e2b45a" />
            <h3 style={{ marginTop: 12 }}>No matching movies found</h3>
            <p style={{ color: 'var(--ink-secondary)' }}>
              Try clearing your filters or switching cities in the top bar.
            </p>
          </div>
        ) : (
          <div className="movie-grid">
            {movies.map((movie) => (
              <Link key={movie.id} to={`/movies/${movie.id}`} className="movie-card">
                <div
                  className="poster-art"
                  style={{
                    background:
                      movie.posterAccent || 'linear-gradient(155deg, #274060, #c58940)',
                  }}
                >
                  <div className="poster-top">
                    <span className="chip mono">{movie.rating}</span>
                    <span className="chip chip-gold mono">
                      <Star size={11} /> {movie.imdbScore || '8.1'}
                    </span>
                  </div>
                  <h3 className="poster-title-overlay">{movie.title}</h3>
                </div>
                <div className="movie-card-body">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="chip">{movie.genre}</span>
                    <span className="chip">{movie.language}</span>
                    <span className="chip mono">{formatDuration(movie.durationMins)}</span>
                  </div>
                  <p className="movie-card-desc">{movie.description}</p>
                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    <span
                      style={{
                        color: 'var(--gold-bright)',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                      }}
                    >
                      View Showtimes →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
