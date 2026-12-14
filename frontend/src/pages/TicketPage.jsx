import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Printer } from 'lucide-react';
import { api } from '../api/endpoints';
import { TicketStub } from '../components/TicketStub';

export function TicketPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const justConfirmed = Boolean(location.state?.justConfirmed);

  const [booking, setBooking] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) return;
    let active = true;
    api
      .getTicket(bookingId)
      .then((data) => {
        if (active) setBooking(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load ticket');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId, booking]);

  if (loading) {
    return (
      <main className="container page-shell">
        <p style={{ color: 'var(--ink-secondary)' }}>Loading ticket...</p>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="container page-shell">
        <div className="alert alert-error">{error || 'Ticket not found'}</div>
        <Link to="/bookings" className="btn btn-secondary">
          <ArrowLeft size={16} strokeWidth={1.5} /> My bookings
        </Link>
      </main>
    );
  }

  return (
    <main className="container page-shell">
      <div
        style={{
          maxWidth: 680,
          margin: '0 auto 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <Link to="/bookings" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} strokeWidth={1.5} /> My bookings
        </Link>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => window.print()}
        >
          <Printer size={16} strokeWidth={1.5} /> Print ticket
        </button>
      </div>

      {justConfirmed && (
        <div className="alert alert-success" style={{ maxWidth: 680, margin: '0 auto 20px' }}>
          <CheckCircle2 size={16} strokeWidth={1.5} />
          <span>Booking confirmed. Present this admit pass at the auditorium entrance.</span>
        </div>
      )}

      <TicketStub booking={booking} />
    </main>
  );
}
