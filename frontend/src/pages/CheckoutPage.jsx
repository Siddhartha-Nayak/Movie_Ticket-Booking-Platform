import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, CreditCard, ShieldAlert, XCircle } from 'lucide-react';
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
        if (active) setError(err.message || 'Could not load booking.');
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
      setError(err.message || 'Payment failed. Please retry.');
      // Generate a fresh key after a declined attempt so retry is processed cleanly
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
      setError(err.message || 'Failed to release hold.');
    }
  };

  if (loading) {
    return (
      <main className="container page-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Loading checkout session...</p>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="container page-shell">
        <div className="alert alert-error">{error || 'Booking not found.'}</div>
        <Link to="/" className="btn btn-secondary">
          Return Home
        </Link>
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
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 22,
        }}
      >
        <div>
          <span className="hero-eyebrow" style={{ marginBottom: 4 }}>
            Step 2 of 2 • Secure Checkout
          </span>
          <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.9rem' }}>
            Complete Your Booking
          </h1>
        </div>

        <div
          className={`chip ${isExpired ? '' : 'chip-gold'} mono`}
          style={{ padding: '10px 16px', fontSize: '0.95rem' }}
        >
          <Clock size={16} />
          {isExpired ? 'Hold Expired' : `Seats held for ${formatCountdown(remainingMs)}`}
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <ShieldAlert size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="two-col">
        <section className="surface-card" style={{ padding: 26 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px', fontSize: '1.3rem' }}>
            Simulated Payment Gateway
          </h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: 0 }}>
            Choose a test payment outcome to verify both idempotent booking confirmation and failure retry while your seats remain locked.
          </p>

          <div style={{ display: 'grid', gap: 12, marginBottom: 22 }}>
            <label
              className="surface-card"
              style={{
                padding: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
                borderColor:
                  simulateOutcome === 'SUCCESS' ? 'var(--gold)' : 'var(--border-subtle)',
              }}
            >
              <input
                type="radio"
                name="paymentMode"
                value="SUCCESS"
                checked={simulateOutcome === 'SUCCESS'}
                onChange={() => setSimulateOutcome('SUCCESS')}
              />
              <CheckCircle2 size={18} color="#34c77b" />
              <div>
                <strong>Authorize Payment (Success)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Marks seats BOOKED and issues your E-Ticket immediately.
                </div>
              </div>
            </label>

            <label
              className="surface-card"
              style={{
                padding: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
                borderColor:
                  simulateOutcome === 'FAILURE' ? 'var(--crimson)' : 'var(--border-subtle)',
              }}
            >
              <input
                type="radio"
                name="paymentMode"
                value="FAILURE"
                checked={simulateOutcome === 'FAILURE'}
                onChange={() => setSimulateOutcome('FAILURE')}
              />
              <XCircle size={18} color="#d64550" />
              <div>
                <strong>Simulate Bank Decline (Failure & Retry)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Returns a payment error while preserving your 7-minute seat lock so you can retry.
                </div>
              </div>
            </label>
          </div>

          <div
            style={{
              fontSize: '0.76rem',
              color: 'var(--ink-muted)',
              marginBottom: 20,
            }}
            className="mono"
          >
            Idempotency-Key: {idempotencyKeyRef.current}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting || isExpired}
              onClick={handleConfirm}
            >
              <CreditCard size={16} />
              {submitting
                ? 'Processing payment...'
                : `Pay ${formatCurrency(booking.totalAmount)}`}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={handleReleaseAndCancel}
            >
              Cancel & Release Seats
            </button>
          </div>
        </section>

        <aside className="surface-card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.25rem' }}>
            Order Summary
          </h3>
          <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{booking.show?.movieTitle}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
            {booking.show?.theaterName} • {booking.show?.screenName}
          </div>
          <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--gold-bright)', marginTop: 4 }}>
            {formatShowDate(booking.show?.startTime)} • {formatShowTime(booking.show?.startTime)}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '16px 0' }}>
            {(booking.seatLabels || []).map((label) => (
              <span key={label} className="chip chip-gold mono">
                {label}
              </span>
            ))}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <span style={{ color: 'var(--ink-secondary)' }}>Amount Due</span>
            <span className="mono" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--gold-bright)' }}>
              {formatCurrency(booking.totalAmount)}
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
