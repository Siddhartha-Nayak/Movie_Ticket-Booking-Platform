import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Clock, CreditCard, ShieldAlert } from 'lucide-react';
import { api } from '../api/endpoints';
import { generateIdempotencyKey } from '../api/httpClient';
import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

function formatCountdown(ms) {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function CheckoutPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [submitting, setSubmitting] = useState(false);
  const [simulateOutcome, setSimulateOutcome] = useState('SUCCESS');
  const [error, setError] = useState('');
  const [remainingMs, setRemainingMs] = useState(7 * 60 * 1000);

  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  useEffect(() => {
    if (booking) return;
    let active = true;
    api
      .getTicket(bookingId)
      .then((data) => {
        if (active) setBooking(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load booking');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId, booking]);

  useEffect(() => {
    if (!booking?.lockExpiresAt || booking.status !== 'PENDING') return undefined;
    const tick = () => {
      const diff = new Date(booking.lockExpiresAt).getTime() - Date.now();
      setRemainingMs(Math.max(0, diff));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [booking]);

  const isExpired = booking?.status === 'EXPIRED' || remainingMs <= 0;

  const handleConfirm = async () => {
    setSubmitting(true);
    setError('');
    try {
      const confirmed = await api.confirmBooking(bookingId, {
        simulateOutcome,
        idempotencyKey: idempotencyKeyRef.current,
      });
      navigate(`/bookings/${confirmed.id}/ticket`, {
        replace: true,
        state: { booking: confirmed, justConfirmed: true },
      });
    } catch (err) {
      setError(err.message || 'Payment failed');
      idempotencyKeyRef.current = generateIdempotencyKey();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseAndCancel = async () => {
    try {
      await api.cancelBooking(bookingId);
      navigate(booking?.showId ? `/shows/${booking.showId}/seats` : '/');
    } catch (err) {
      setError(err.message || 'Failed to release hold');
    }
  };

  if (loading) {
    return (
      <main className="container page-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Loading checkout...</p>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="container page-shell">
        <div className="alert alert-error">{error || 'Booking not found'}</div>
        <Link to="/" className="btn btn-secondary">
          Back to listings
        </Link>
      </main>
    );
  }

  return (
    <main className="container page-shell">
      <div className="section-header" style={{ marginBottom: 24 }}>
        <h1 className="section-title">Checkout</h1>
        <span className={`stamp ${isExpired ? '' : 'stamp-accent'}`} style={{ padding: '6px 12px', fontSize: 13 }}>
          <Clock size={16} strokeWidth={1.5} />
          {isExpired ? 'Hold expired' : `Held ${formatCountdown(remainingMs)}`}
        </span>
      </div>

      {error && (
        <div className="alert alert-error">
          <ShieldAlert size={16} strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}

      <div className="two-col">
        <section className="surface-card" style={{ padding: 24 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.15, margin: '0 0 8px', fontSize: 22 }}>
            Payment confirmation
          </h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: 14, marginTop: 0, marginBottom: 20 }}>
            Select an outcome to test idempotent confirmation or retry after a declined charge while your seats remain locked.
          </p>

          <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
            <label
              className="surface-card"
              style={{
                padding: 16,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                cursor: 'pointer',
                backgroundColor: simulateOutcome === 'SUCCESS' ? 'var(--bg-raised)' : 'var(--bg-card)',
                borderColor:
                  simulateOutcome === 'SUCCESS' ? 'var(--accent-border)' : 'var(--border-hairline)',
              }}
            >
              <input
                type="radio"
                name="paymentMode"
                value="SUCCESS"
                checked={simulateOutcome === 'SUCCESS'}
                onChange={() => setSimulateOutcome('SUCCESS')}
                style={{ marginTop: 4 }}
              />
              <div>
                <div style={{ fontWeight: 500 }}>Authorize payment</div>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Marks seats booked and issues the admit pass immediately.
                </div>
              </div>
            </label>

            <label
              className="surface-card"
              style={{
                padding: 16,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                cursor: 'pointer',
                backgroundColor: simulateOutcome === 'FAILURE' ? 'var(--bg-raised)' : 'var(--bg-card)',
                borderColor:
                  simulateOutcome === 'FAILURE' ? 'rgba(229, 72, 77, 0.4)' : 'var(--border-hairline)',
              }}
            >
              <input
                type="radio"
                name="paymentMode"
                value="FAILURE"
                checked={simulateOutcome === 'FAILURE'}
                onChange={() => setSimulateOutcome('FAILURE')}
                style={{ marginTop: 4 }}
              />
              <div>
                <div style={{ fontWeight: 500 }}>Simulate declined charge</div>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Returns a payment error while preserving your 7-minute seat lock for retry.
                </div>
              </div>
            </label>
          </div>

          <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 20 }}>
            Idempotency-Key · {idempotencyKeyRef.current}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={submitting || isExpired}
              onClick={handleConfirm}
            >
              <CreditCard size={16} strokeWidth={1.5} />
              {submitting
                ? 'Processing...'
                : `Pay ${formatCurrency(booking.totalAmount)}`}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-lg"
              disabled={submitting}
              onClick={handleReleaseAndCancel}
            >
              Release seats
            </button>
          </div>
        </section>

        <aside className="surface-card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.15, margin: '0 0 12px', fontSize: 20 }}>
            Order summary
          </h3>
          <div style={{ fontWeight: 500, fontSize: 15 }}>{booking.show?.movieTitle}</div>
          <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
            {booking.show?.theaterName} · {booking.show?.screenName}
          </div>
          <div className="mono" style={{ fontSize: 13, color: 'var(--accent)', marginTop: 4 }}>
            {formatShowDate(booking.show?.startTime)}, {formatShowTime(booking.show?.startTime)}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '16px 0' }}>
            {(booking.seatLabels || []).map((label) => (
              <span key={label} className="stamp stamp-accent">
                {label}
              </span>
            ))}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-hairline)',
              paddingTop: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <span style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>Amount due</span>
            <span className="mono" style={{ fontSize: 24, fontWeight: 500, color: 'var(--ink-primary)' }}>
              {formatCurrency(booking.totalAmount)}
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
