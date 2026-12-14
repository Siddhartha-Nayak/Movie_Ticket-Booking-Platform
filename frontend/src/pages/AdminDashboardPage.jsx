import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Film,
  LayoutDashboard,
  Plus,
  Trash2,
} from 'lucide-react';
import { api } from '../api/endpoints';
import { useCity } from '../context/CityContext';
import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview & Bookings', icon: LayoutDashboard },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'theaters', label: 'Theaters & Screens', icon: Building2 },
  { id: 'shows', label: 'Shows', icon: CalendarClock },
];

export function AdminDashboardPage() {
  const { cities, refreshCities } = useCity();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [bookingReport, setBookingReport] = useState({ summary: {}, bookings: [] });
  const [movies, setMovies] = useState([]);
  const [theaters, setTheaters] = useState([]);
  const [shows, setShows] = useState([]);

  // Forms
  const [movieForm, setMovieForm] = useState({
    title: '',
    language: 'English',
    genre: 'Sci-Fi',
    durationMins: 140,
    rating: 'UA 13+',
    releaseDate: new Date().toISOString().slice(0, 10),
    description: '',
  });
  const [cityForm, setCityForm] = useState({ name: '', state: '' });
  const [theaterForm, setTheaterForm] = useState({ cityId: '', name: '', address: '' });
  const [screenForm, setScreenForm] = useState({
    theaterId: '',
    name: 'Audi 3 • Dolby',
    totalRows: 6,
    totalCols: 10,
  });
  const [showForm, setShowForm] = useState({
    movieId: '',
    screenId: '',
    startTime: `${new Date().toISOString().slice(0, 10)}T19:30`,
  });

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [report, movieList, theaterList, showList] = await Promise.all([
        api.getAdminBookings(),
        api.getMovies({}),
        api.getTheaters(),
        api.getAdminShows(),
      ]);
      setBookingReport(report);
      setMovies(movieList);
      setTheaters(theaterList);
      setShows(showList);
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const notify = (msg) => {
    setFeedback(msg);
    setError('');
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    try {
      await api.createMovie(movieForm);
      setMovieForm({
        title: '',
        language: 'English',
        genre: 'Sci-Fi',
        durationMins: 140,
        rating: 'UA 13+',
        releaseDate: new Date().toISOString().slice(0, 10),
        description: '',
      });
      await loadAll();
      notify('Movie added to catalog.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteMovie = async (id) => {
    try {
      await api.deleteMovie(id);
      await loadAll();
      notify('Movie deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCity = async (e) => {
    e.preventDefault();
    try {
      await api.createCity(cityForm);
      setCityForm({ name: '', state: '' });
      await refreshCities();
      notify('City added.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateTheater = async (e) => {
    e.preventDefault();
    try {
      await api.createTheater({
        ...theaterForm,
        cityId: Number(theaterForm.cityId || cities[0]?.id),
      });
      setTheaterForm({ cityId: '', name: '', address: '' });
      await loadAll();
      notify('Theater created.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateScreen = async (e) => {
    e.preventDefault();
    const targetTheaterId = Number(screenForm.theaterId || theaters[0]?.id);
    if (!targetTheaterId) {
      setError('Create a theater first.');
      return;
    }
    try {
      await api.createScreen(targetTheaterId, {
        name: screenForm.name,
        totalRows: Number(screenForm.totalRows),
        totalCols: Number(screenForm.totalCols),
      });
      await loadAll();
      notify('Screen & seat layout generated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateShow = async (e) => {
    e.preventDefault();
    const allScreens = theaters.flatMap((t) =>
      (t.screens || []).map((s) => ({ ...s, theaterName: t.name }))
    );
    const movieId = Number(showForm.movieId || movies[0]?.id);
    const screenId = Number(showForm.screenId || allScreens[0]?.id);
    try {
      await api.createShow({
        movieId,
        screenId,
        startTime: showForm.startTime.length === 16 ? `${showForm.startTime}:00` : showForm.startTime,
      });
      await loadAll();
      notify('Show scheduled and show seats initialized.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteShow = async (id) => {
    try {
      await api.deleteShow(id);
      await loadAll();
      notify('Show removed.');
    } catch (err) {
      setError(err.message);
    }
  };

  const allScreens = theaters.flatMap((t) =>
    (t.screens || []).map((s) => ({ ...s, theaterName: t.name }))
  );

  return (
    <main className="container page-shell">
      <div style={{ marginBottom: 22 }}>
        <span className="hero-eyebrow" style={{ marginBottom: 4 }}>
          Admin Portal
        </span>
        <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '2rem' }}>
          Operations & Catalog Control
        </h1>
      </div>

      <div className="pill-group" style={{ marginBottom: 22 }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`filter-pill ${activeTab === id ? 'active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--ink-secondary)' }}>Loading admin console...</p>
      ) : (
        <>
          {activeTab === 'overview' && (
            <section>
              <div className="kpi-grid">
                <div className="surface-card kpi-card">
                  <div className="kpi-label">Confirmed Revenue</div>
                  <div className="kpi-value mono">
                    {formatCurrency(bookingReport.summary?.totalRevenue || 0)}
                  </div>
                </div>
                <div className="surface-card kpi-card">
                  <div className="kpi-label">Confirmed Bookings</div>
                  <div className="kpi-value mono">
                    {bookingReport.summary?.confirmedBookings || 0}
                  </div>
                </div>
                <div className="surface-card kpi-card">
                  <div className="kpi-label">Active Movies</div>
                  <div className="kpi-value mono">{movies.length}</div>
                </div>
                <div className="surface-card kpi-card">
                  <div className="kpi-label">Scheduled Shows</div>
                  <div className="kpi-value mono">
                    {bookingReport.summary?.activeShows || shows.length}
                  </div>
                </div>
              </div>

              <div className="surface-card" style={{ padding: 22 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px', fontSize: '1.3rem' }}>
                  Recent Bookings
                </h2>
                {bookingReport.bookings?.length === 0 ? (
                  <p style={{ color: 'var(--ink-secondary)', margin: 0 }}>
                    No bookings recorded yet. Book a seat from the customer flow to see live revenue & records here.
                  </p>
                ) : (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Customer</th>
                          <th>Movie</th>
                          <th>Showtime</th>
                          <th>Seats</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookingReport.bookings.map((b) => (
                          <tr key={b.id}>
                            <td className="mono">{b.bookingCode}</td>
                            <td>{b.userName}</td>
                            <td>{b.show?.movieTitle}</td>
                            <td className="mono">
                              {formatShowDate(b.show?.startTime)} {formatShowTime(b.show?.startTime)}
                            </td>
                            <td className="mono">{(b.seatLabels || []).join(', ')}</td>
                            <td className="mono">{formatCurrency(b.totalAmount)}</td>
                            <td>
                              <span className={`status-badge status-${b.status}`}>{b.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {activeTab === 'movies' && (
            <section style={{ display: 'grid', gap: 22 }}>
              <form className="surface-card" style={{ padding: 22 }} onSubmit={handleCreateMovie}>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 16px', fontSize: '1.3rem' }}>
                  Add New Movie
                </h2>
                <div className="form-grid">
                  <div className="field">
                    <label>Title</label>
                    <input
                      className="input"
                      required
                      value={movieForm.title}
                      onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Genre</label>
                    <input
                      className="input"
                      required
                      value={movieForm.genre}
                      onChange={(e) => setMovieForm({ ...movieForm, genre: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Language</label>
                    <input
                      className="input"
                      required
                      value={movieForm.language}
                      onChange={(e) => setMovieForm({ ...movieForm, language: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Duration (mins)</label>
                    <input
                      className="input"
                      type="number"
                      min={60}
                      max={260}
                      required
                      value={movieForm.durationMins}
                      onChange={(e) =>
                        setMovieForm({ ...movieForm, durationMins: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Rating</label>
                    <input
                      className="input"
                      value={movieForm.rating}
                      onChange={(e) => setMovieForm({ ...movieForm, rating: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Release Date</label>
                    <input
                      className="input"
                      type="date"
                      value={movieForm.releaseDate}
                      onChange={(e) =>
                        setMovieForm({ ...movieForm, releaseDate: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="field" style={{ marginTop: 14 }}>
                  <label>Synopsis</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={movieForm.description}
                    onChange={(e) =>
                      setMovieForm({ ...movieForm, description: e.target.value })
                    }
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
                  <Plus size={15} /> Create Movie
                </button>
              </form>

              <div className="surface-card" style={{ padding: 22 }}>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Genre</th>
                        <th>Language</th>
                        <th>Duration</th>
                        <th>Rating</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movies.map((m) => (
                        <tr key={m.id}>
                          <td>
                            <strong>{m.title}</strong>
                          </td>
                          <td>{m.genre}</td>
                          <td>{m.language}</td>
                          <td className="mono">{m.durationMins}m</td>
                          <td>{m.rating}</td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteMovie(m.id)}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'theaters' && (
            <section style={{ display: 'grid', gap: 22 }}>
              <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
                <form className="surface-card" style={{ padding: 20 }} onSubmit={handleCreateCity}>
                  <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Add City</h3>
                  <div style={{ display: 'grid', gap: 12 }}>
                    <input
                      className="input"
                      placeholder="City name (e.g. Pune)"
                      required
                      value={cityForm.name}
                      onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })}
                    />
                    <input
                      className="input"
                      placeholder="State"
                      value={cityForm.state}
                      onChange={(e) => setCityForm({ ...cityForm, state: e.target.value })}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <Plus size={14} /> Add City
                    </button>
                  </div>
                </form>

                <form className="surface-card" style={{ padding: 20 }} onSubmit={handleCreateTheater}>
                  <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Add Theater</h3>
                  <div style={{ display: 'grid', gap: 12 }}>
                    <select
                      className="select"
                      value={theaterForm.cityId || cities[0]?.id || ''}
                      onChange={(e) =>
                        setTheaterForm({ ...theaterForm, cityId: e.target.value })
                      }
                    >
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      placeholder="Theater name"
                      required
                      value={theaterForm.name}
                      onChange={(e) =>
                        setTheaterForm({ ...theaterForm, name: e.target.value })
                      }
                    />
                    <input
                      className="input"
                      placeholder="Address"
                      value={theaterForm.address}
                      onChange={(e) =>
                        setTheaterForm({ ...theaterForm, address: e.target.value })
                      }
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <Plus size={14} /> Add Theater
                    </button>
                  </div>
                </form>

                <form className="surface-card" style={{ padding: 20 }} onSubmit={handleCreateScreen}>
                  <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Add Screen & Seat Grid</h3>
                  <div style={{ display: 'grid', gap: 12 }}>
                    <select
                      className="select"
                      value={screenForm.theaterId || theaters[0]?.id || ''}
                      onChange={(e) =>
                        setScreenForm({ ...screenForm, theaterId: e.target.value })
                      }
                    >
                      {theaters.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      placeholder="Screen name"
                      required
                      value={screenForm.name}
                      onChange={(e) =>
                        setScreenForm({ ...screenForm, name: e.target.value })
                      }
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <input
                        className="input"
                        type="number"
                        min={3}
                        max={12}
                        value={screenForm.totalRows}
                        onChange={(e) =>
                          setScreenForm({ ...screenForm, totalRows: e.target.value })
                        }
                        placeholder="Rows"
                      />
                      <input
                        className="input"
                        type="number"
                        min={6}
                        max={16}
                        value={screenForm.totalCols}
                        onChange={(e) =>
                          setScreenForm({ ...screenForm, totalCols: e.target.value })
                        }
                        placeholder="Cols"
                      />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      <Plus size={14} /> Generate Screen
                    </button>
                  </div>
                </form>
              </div>

              <div className="surface-card" style={{ padding: 22 }}>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Theater</th>
                        <th>City</th>
                        <th>Screens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {theaters.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <strong>{t.name}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                              {t.address}
                            </div>
                          </td>
                          <td>{t.cityName}</td>
                          <td>
                            {(t.screens || []).map((s) => (
                              <span key={s.id} className="chip" style={{ marginRight: 6 }}>
                                {s.name} ({s.totalRows}×{s.totalCols})
                              </span>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'shows' && (
            <section style={{ display: 'grid', gap: 22 }}>
              <form className="surface-card" style={{ padding: 22 }} onSubmit={handleCreateShow}>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 16px', fontSize: '1.3rem' }}>
                  Schedule New Show
                </h2>
                <div className="form-grid">
                  <div className="field">
                    <label>Movie</label>
                    <select
                      className="select"
                      value={showForm.movieId || movies[0]?.id || ''}
                      onChange={(e) => setShowForm({ ...showForm, movieId: e.target.value })}
                    >
                      {movies.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Theater & Screen</label>
                    <select
                      className="select"
                      value={showForm.screenId || allScreens[0]?.id || ''}
                      onChange={(e) => setShowForm({ ...showForm, screenId: e.target.value })}
                    >
                      {allScreens.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.theaterName} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Start Date & Time</label>
                    <input
                      className="input"
                      type="datetime-local"
                      required
                      value={showForm.startTime}
                      onChange={(e) => setShowForm({ ...showForm, startTime: e.target.value })}
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
                  <Plus size={15} /> Schedule Show
                </button>
              </form>

              <div className="surface-card" style={{ padding: 22 }}>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Movie</th>
                        <th>Theater / Screen</th>
                        <th>Start Time</th>
                        <th>Availability</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shows.slice(0, 25).map((sh) => (
                        <tr key={sh.id}>
                          <td>
                            <strong>{sh.movieTitle}</strong>
                          </td>
                          <td>
                            {sh.theaterName} • {sh.screenName}
                          </td>
                          <td className="mono">
                            {formatShowDate(sh.startTime)} {formatShowTime(sh.startTime)}
                          </td>
                          <td className="mono">
                            {sh.availableSeats}/{sh.totalSeats}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteShow(sh.id)}
                            >
                              <Trash2 size={14} /> Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
