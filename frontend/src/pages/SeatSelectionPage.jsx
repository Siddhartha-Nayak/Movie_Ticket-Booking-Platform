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
      setError(err.message || 'Could not load seat map');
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
        setError('Maximum 8 seats per booking');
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
      setError(err.message || 'Unable to lock selected seats');
      await loadSeats();
    } finally {
      setLocking(false);
    }
  };

  if (loading) {
    return (
      <main className="container page-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Loading auditorium layout...</p>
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
          marginBottom: 24,
        }}
      >
        <Link
          to={show ? `/movies/${show.movieId}` : '/'}
          className="btn btn-secondary btn-sm"
        >
          <ArrowLeft size={16} strokeWidth={1.5} /> Back to showtimes
        </Link>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadSeats}>
          <RefreshCw size={16} strokeWidth={1.5} /> Refresh seats
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="two-col">
        <section className="surface-card" style={{ padding: 24, overflowX: 'auto' }}>
          {show && (
            <div style={{ marginBottom: 24 }}>
              <h1 className="section-title" style={{ marginBottom: 4 }}>
                {show.movieTitle}
              </h1>
              <div style={{ fontSize: 14, color: 'var(--ink-secondary)' }}>
                {show.theaterName} · {show.screenName} ·{' '}
                <span className="mono" style={{ color: 'var(--ink-primary)' }}>
                  {formatShowDate(show.startTime)}, {formatShowTime(show.startTime)}
                </span>
              </div>
            </div>
          )}

          <SeatMap seats={seats} selectedIds={selectedIds} onToggleSeat={toggleSeat} />
        </section>

        <aside className="surface-card" style={{ padding: 24, position: 'sticky', top: 80 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.15, margin: '0 0 16px', fontSize: 22 }}>
            Booking summary
          </h2>

          {selectedSeats.length === 0 ? (
            <p style={{ color: 'var(--ink-secondary)', fontSize: 14, marginTop: 0, marginBottom: 20 }}>
              Select available seats on the map to hold them for 7 minutes during checkout.
            </p>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                {selectedSeats.map((s) => (
                  <span key={s.id} className="stamp stamp-accent">
                    {s.label} · {formatCurrency(s.price)}
                  </span>
                ))}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border-hairline)',
                  paddingTop: 16,
                  marginBottom: 20,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>
                  Total ({selectedSeats.length} {selectedSeats.length > 1 ? 'seats' : 'seat'})
                </span>
                <span className="mono" style={{ fontSize: 24, fontWeight: 500, color: 'var(--ink-primary)' }}>
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            disabled={selectedIds.length === 0 || locking}
            onClick={handleLockAndContinue}
          >
            <Lock size={16} strokeWidth={1.5} />
            {locking
              ? 'Locking seats...'
              : isAuthenticated
              ? 'Hold seats and continue'
              : 'Sign in to hold seats'}
          </button>

          <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 12, marginBottom: 0 }}>
            Seats are locked at the database row level so two bookings cannot claim the same seat.
          </p>
        </aside>
      </div>
    </main>
  );
}
