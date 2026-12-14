import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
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
        if (active) setError(err.message || 'Unable to load movie details');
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
        <p style={{ color: 'var(--ink-secondary)' }}>Loading showtimes...</p>
      </main>
    );
  }

  if (error || !movie) {
    return (
      <main className="container page-shell">
        <div className="alert alert-error">{error || 'Movie not found'}</div>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} strokeWidth={1.5} /> Back to listings
        </Link>
      </main>
    );
  }

  return (
    <main className="container page-shell">
      <Link to="/" className="btn btn-secondary btn-sm" style={{ marginBottom: 24 }}>
        <ArrowLeft size={16} strokeWidth={1.5} /> All movies
      </Link>

      <section className="surface-card" style={{ padding: 32, marginBottom: 32 }}>
        <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 12 }}>
          {movie.genre} · {movie.language} · {formatDuration(movie.durationMins)} · {movie.rating} · Release {movie.releaseDate}
        </div>
        <h1 className="section-title" style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', marginBottom: 12 }}>
          {movie.title}
        </h1>
        <p style={{ color: 'var(--ink-secondary)', margin: 0, maxWidth: '62ch', lineHeight: 1.6 }}>
          {movie.description}
        </p>
      </section>

      <section>
        <div className="section-header">
          <h2 className="section-title" style={{ fontSize: 24 }}>
            Showtimes{selectedCity ? ` in ${selectedCity.name}` : ''}
          </h2>
          <span className="section-meta">{shows.length} screenings</span>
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
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 2 }}>
                {d.weekday}
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 15,
                  fontWeight: 500,
                  color: selectedDate === d.value ? 'var(--accent)' : 'var(--ink-primary)',
                }}
              >
                {d.dayNum} {d.month}
              </div>
            </button>
          ))}
        </div>

        {showsByTheater.length === 0 ? (
          <div className="surface-card" style={{ padding: 24 }}>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
              No shows scheduled for this date in {selectedCity?.name || 'the selected city'}. Try another date or switch city.
            </p>
          </div>
        ) : (
          showsByTheater.map((group) => (
            <div key={group.theaterName} className="surface-card theater-group">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <MapPin size={16} strokeWidth={1.5} style={{ color: 'var(--ink-muted)', marginTop: 4 }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500 }}>
                    {group.theaterName}
                  </h3>
                  <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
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
                    <span className="mono" style={{ fontSize: 15, fontWeight: 500, color: 'var(--ink-primary)' }}>
                      {formatShowTime(show.startTime)}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {show.screenName}
                    </span>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--positive)' }}>
                      {show.availableSeats} open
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
