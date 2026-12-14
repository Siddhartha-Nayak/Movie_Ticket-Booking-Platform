import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, RefreshCw } from 'lucide-react';
import { api } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { SeatMap } from '../components/SeatMap';
import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

export function SeatSelectionPage() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [show, setShow] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState('');

  const loadSeats = useCallback(async () => {
    setError('');
    try {
      const data = await api.getShowSeats(showId);
      setShow(data.show);
      setSeats(data.seats || []);
      setSelectedIds((prev) =>
        prev.filter((id) => {
          const seat = (data.seats || []).find((s) => s.id === id);
          return seat && seat.status === 'AVAILABLE';
        })
      );
    } catch (err) {
      setError(err.message || 'Could not load seat map.');
    } finally {
      setLoading(false);
    }
  }, [showId]);

  useEffect(() => {
    loadSeats();
  }, [loadSeats]);

  const toggleSeat = (seat) => {
    setError('');
    setSelectedIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= 8) {
        setError('You can select up to 8 seats per booking.');
        return prev;
      }
      return [...prev, seat.id];
    });
  };

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedIds.includes(s.id)),
    [seats, selectedIds]
  );

  const totalAmount = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + s.price, 0),
    [selectedSeats]
  );

  const handleLockAndContinue = async () => {
    if (selectedIds.length === 0) return;

    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `/shows/${showId}/seats` } });
      return;
    }

    setLocking(true);
    setError('');
    try {
      const booking = await api.lockSeats({
        showId: Number(showId),
        seatIds: selectedIds,
      });
      navigate(`/checkout/${booking.id}`, { state: { booking } });
    } catch (err) {
      setError(err.message || 'Unable to lock selected seats.');
      await loadSeats();
    } finally {
      setLocking(false);
    }
  };

  if (loading) {
    return (
      <main className="container page-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Loading live auditorium layout...</p>
      </main>
    );
  }

  return (
    <main className="container page-shell">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <Link
          to={show ? `/movies/${show.movieId}` : '/'}
          className="btn btn-secondary btn-sm"
        >
          <ArrowLeft size={15} /> Back to Showtimes
        </Link>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadSeats}>
          <RefreshCw size={14} /> Refresh Live Seats
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="two-col">
        <section className="surface-card" style={{ padding: 26, overflowX: 'auto' }}>
          {show && (
            <div style={{ marginBottom: 20 }}>
              <h1 style={{ fontFamily: 'var(--font-display)', margin: '0 0 6px', fontSize: '1.6rem' }}>
                {show.movieTitle}
              </h1>
              <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                {show.theaterName} • {show.screenName} •{' '}
                <span className="mono" style={{ color: 'var(--gold-bright)' }}>
                  {formatShowDate(show.startTime)} at {formatShowTime(show.startTime)}
                </span>
              </div>
            </div>
          )}

          <SeatMap seats={seats} selectedIds={selectedIds} onToggleSeat={toggleSeat} />
        </section>

        <aside className="surface-card" style={{ padding: 24, position: 'sticky', top: 92 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px', fontSize: '1.3rem' }}>
            Booking Summary
          </h2>

          {selectedSeats.length === 0 ? (
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              Tap available seats on the map to hold them for <strong>7 minutes</strong> during checkout.
            </p>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
                {selectedSeats.map((s) => (
                  <span key={s.id} className="chip chip-gold mono">
                    {s.label} • {formatCurrency(s.price)}
                  </span>
                ))}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 14,
                  marginBottom: 20,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ color: 'var(--ink-secondary)' }}>
                  Total ({selectedSeats.length} seat{selectedSeats.length > 1 ? 's' : ''})
                </span>
                <span className="mono" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--gold-bright)' }}>
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </>
          )}

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={selectedIds.length === 0 || locking}
            onClick={handleLockAndContinue}
          >
            <Lock size={15} />
            {locking
              ? 'Locking seats...'
              : isAuthenticated
              ? 'Hold Seats & Proceed to Checkout'
              : 'Sign in to Hold Seats'}
          </button>

          <p style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 12, marginBottom: 0 }}>
            Seats are protected by database row locks (`SELECT ... FOR UPDATE`) to prevent double-booking.
          </p>
        </aside>
      </div>
    </main>
  );
}
