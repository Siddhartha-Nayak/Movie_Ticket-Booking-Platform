import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, Star } from 'lucide-react';
import { api } from '../api/endpoints';
import { useCity } from '../context/CityContext';
import {
  formatDuration,
  formatShowTime,
  getUpcomingDates,
} from '../utils/formatters';

export function MovieDetailPage() {
  const { movieId } = useParams();
  const { selectedCityId, selectedCity } = useCity();
  const dates = useMemo(() => getUpcomingDates(4), []);

  const [selectedDate, setSelectedDate] = useState(dates[0].value);
  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.getMovie(movieId),
      api.getMovieShows(movieId, { cityId: selectedCityId, date: selectedDate }),
    ])
      .then(([movieData, showsData]) => {
        if (!active) return;
        setMovie(movieData);
        setShows(showsData);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load movie details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [movieId, selectedCityId, selectedDate]);

  const showsByTheater = useMemo(() => {
    const map = new Map();
    shows.forEach((show) => {
      const key = show.theaterId || show.theaterName;
      if (!map.has(key)) {
        map.set(key, {
          theaterName: show.theaterName,
          theaterAddress: show.theaterAddress,
          shows: [],
        });
      }
      map.get(key).shows.push(show);
    });
    return Array.from(map.values());
  }, [shows]);

  if (loading) {
    return (
      <main className="container page-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Loading movie & showtimes...</p>
      </main>
    );
  }

  if (error || !movie) {
    return (
      <main className="container page-shell">
        <div className="alert alert-error">{error || 'Movie not found.'}</div>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Now Showing
        </Link>
      </main>
    );
  }

  return (
    <main className="container page-shell">
      <Link
        to="/"
        className="btn btn-secondary btn-sm"
        style={{ marginBottom: 20 }}
      >
        <ArrowLeft size={15} /> All Movies
      </Link>

      <section className="hero-banner" style={{ padding: 30, marginBottom: 28 }}>
        <div>
          <div className="hero-meta" style={{ marginBottom: 14 }}>
            <span className="chip chip-gold">
              <Star size={13} /> {movie.imdbScore || '8.2'}
            </span>
            <span className="chip">{movie.genre}</span>
            <span className="chip">{movie.language}</span>
            <span className="chip">{movie.rating}</span>
            <span className="chip mono">
              <Clock size={13} /> {formatDuration(movie.durationMins)}
            </span>
          </div>
          <h1 className="hero-title" style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)' }}>
            {movie.title}
          </h1>
          <p className="hero-desc" style={{ marginBottom: 0 }}>
            {movie.description}
          </p>
        </div>

        <div
          className="poster-art"
          style={{
            background: movie.posterAccent || 'linear-gradient(155deg, #274060, #c58940)',
            borderRadius: 16,
            border: '1px solid var(--border-gold)',
            minHeight: 200,
          }}
        >
          <span className="chip chip-gold mono" style={{ alignSelf: 'flex-start' }}>
            Release: {movie.releaseDate}
          </span>
          <h2 className="poster-title-overlay">{movie.title}</h2>
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Calendar size={18} color="#e2b45a" />
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.45rem' }}>
            Showtimes {selectedCity ? `in ${selectedCity.name}` : ''}
          </h2>
        </div>

        <div className="date-strip" role="tablist" aria-label="Select date">
          {dates.map((d) => (
            <button
              key={d.value}
              type="button"
              role="tab"
              aria-selected={selectedDate === d.value}
              className={`date-btn ${selectedDate === d.value ? 'active' : ''}`}
              onClick={() => setSelectedDate(d.value)}
            >
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{d.weekday}</div>
              <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {d.dayNum} {d.month}
              </div>
            </button>
          ))}
        </div>

        {showsByTheater.length === 0 ? (
          <div className="surface-card" style={{ padding: 28 }}>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
              No shows scheduled for this date in {selectedCity?.name || 'the selected city'}. Try another date or switch city.
            </p>
          </div>
        ) : (
          showsByTheater.map((group) => (
            <div key={group.theaterName} className="surface-card theater-group">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <MapPin size={18} color="#e2b45a" style={{ marginTop: 2 }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem' }}>{group.theaterName}</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                    {group.theaterAddress}
                  </div>
                </div>
              </div>

              <div className="showtime-grid">
                {group.shows.map((show) => (
                  <Link
                    key={show.id}
                    to={`/shows/${show.id}/seats`}
                    className="showtime-pill"
                  >
                    <span className="mono" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--gold-bright)' }}>
                      {formatShowTime(show.startTime)}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                      {show.screenName}
                    </span>
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--emerald)' }}>
                      {show.availableSeats} seats left
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
