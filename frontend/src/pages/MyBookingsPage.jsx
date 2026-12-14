import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Ticket, XCircle } from 'lucide-react';
import { api } from '../api/endpoints';
import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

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
      setError(err.message || 'Could not load your bookings.');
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
      setMessage('Booking cancelled and seats released back to the show.');
      await loadBookings();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="container page-shell">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 22,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.9rem' }}>
          My Bookings
        </h1>
        <Link to="/" className="btn btn-primary btn-sm">
          Book Another Movie
        </Link>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--ink-secondary)' }}>Loading booking history...</p>
      ) : bookings.length === 0 ? (
        <div className="surface-card" style={{ padding: 40, textAlign: 'center' }}>
          <Ticket size={30} color="#e2b45a" />
          <h3 style={{ marginTop: 12 }}>No bookings yet</h3>
          <p style={{ color: 'var(--ink-secondary)' }}>
            Browse Now Showing and reserve your favorite seats.
          </p>
          <Link to="/" className="btn btn-primary">
            Explore Movies
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="surface-card"
              style={{
                padding: 22,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.3rem' }}>
                    {booking.show?.movieTitle}
                  </h2>
                  <span className={`status-badge status-${booking.status}`}>
                    {booking.status}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 14,
                    fontSize: '0.86rem',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} color="#e2b45a" />
                    {booking.show?.theaterName} ({booking.show?.screenName})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} color="#e2b45a" />
                    {formatShowDate(booking.show?.startTime)}
                  </span>
                  <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--gold-bright)' }}>
                    <Clock size={14} />
                    {formatShowTime(booking.show?.startTime)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {(booking.seatLabels || []).map((label) => (
                    <span key={label} className="chip chip-gold mono">
                      {label}
                    </span>
                  ))}
                  <span className="chip mono">{booking.bookingCode}</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
                <div className="mono" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--gold-bright)' }}>
                  {formatCurrency(booking.totalAmount)}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {booking.status === 'PENDING' && (
                    <Link
                      to={`/checkout/${booking.id}`}
                      state={{ booking }}
                      className="btn btn-primary btn-sm"
                    >
                      Resume Checkout
                    </Link>
                  )}
                  {booking.status === 'CONFIRMED' && (
                    <Link
                      to={`/bookings/${booking.id}/ticket`}
                      state={{ booking }}
                      className="btn btn-secondary btn-sm"
                    >
                      <Ticket size={14} /> View E-Ticket
                    </Link>
                  )}
                  {(booking.status === 'CONFIRMED' || booking.status === 'PENDING') && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                    >
                      <XCircle size={14} />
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
