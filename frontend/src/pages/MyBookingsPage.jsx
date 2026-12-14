import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, XCircle } from 'lucide-react';
import { api } from '../api/endpoints';
import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

const STATUS_LABEL = {
  CONFIRMED: 'Confirmed',
  PENDING: 'Held',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

export function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const list = await api.getMyBookings();
      setBookings(list);
    } catch (err) {
      setError(err.message || 'Could not load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    setError('');
    setMessage('');
    try {
      await api.cancelBooking(bookingId);
      setMessage('Booking cancelled and seats returned to available inventory.');
      await loadBookings();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="container page-shell">
      <div className="section-header" style={{ marginBottom: 24 }}>
        <h1 className="section-title">My bookings</h1>
        <Link to="/" className="btn btn-primary btn-sm">
          Book another show
        </Link>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--ink-secondary)' }}>Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="surface-card" style={{ padding: 32, textAlign: 'center' }}>
          <Ticket size={16} strokeWidth={1.5} style={{ color: 'var(--ink-muted)' }} />
          <h3 style={{ fontWeight: 500, margin: '12px 0 4px' }}>No bookings yet</h3>
          <p style={{ color: 'var(--ink-secondary)', margin: '0 0 16px', fontSize: 14 }}>
            Choose a movie from Now showing to reserve seats.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse movies
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="surface-card"
              style={{
                padding: 24,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.15, margin: 0, fontSize: 22 }}>
                    {booking.show?.movieTitle}
                  </h2>
                  <span className={`status-badge status-${booking.status}`}>
                    <span className="status-dot" />
                    {STATUS_LABEL[booking.status] || booking.status}
                  </span>
                </div>

                <div style={{ fontSize: 14, color: 'var(--ink-secondary)' }}>
                  {booking.show?.theaterName} · {booking.show?.screenName} ·{' '}
                  <span className="mono" style={{ color: 'var(--ink-primary)' }}>
                    {formatShowDate(booking.show?.startTime)}, {formatShowTime(booking.show?.startTime)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  {(booking.seatLabels || []).map((label) => (
                    <span key={label} className="stamp stamp-accent">
                      {label}
                    </span>
                  ))}
                  <span className="stamp">{booking.bookingCode}</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                <div className="mono" style={{ fontSize: 20, fontWeight: 500, color: 'var(--ink-primary)' }}>
                  {formatCurrency(booking.totalAmount)}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {booking.status === 'PENDING' && (
                    <Link
                      to={`/checkout/${booking.id}`}
                      state={{ booking }}
                      className="btn btn-primary btn-sm"
                    >
                      Resume checkout
                    </Link>
                  )}
                  {booking.status === 'CONFIRMED' && (
                    <Link
                      to={`/bookings/${booking.id}/ticket`}
                      state={{ booking }}
                      className="btn btn-secondary btn-sm"
                    >
                      <Ticket size={16} strokeWidth={1.5} /> View ticket
                    </Link>
                  )}
                  {(booking.status === 'CONFIRMED' || booking.status === 'PENDING') && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                    >
                      <XCircle size={16} strokeWidth={1.5} />
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
