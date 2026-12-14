import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

function BarcodePattern({ code }) {
  const seed = (code || 'CINEVAULT').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bars = Array.from({ length: 28 }, (_, i) => {
    const width = ((seed + i * 17) % 3) + 1;
    const active = (seed + i * 11) % 4 !== 0;
    return { width, active };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          padding: '8px 12px',
          background: '#f5f0e6',
          borderRadius: 8,
        }}
      >
        {bars.map((bar, idx) => (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              width: bar.width * 2,
              height: 44,
              background: bar.active ? '#0a0a0d' : 'transparent',
            }}
          />
        ))}
      </div>
      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--gold-bright)' }}>
        {code}
      </span>
    </div>
  );
}

export function TicketStub({ booking }) {
  const show = booking.show || {};

  return (
    <article className="ticket-stub">
      <div className="ticket-top">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <span className="hero-eyebrow" style={{ marginBottom: 6 }}>
              <Ticket size={14} /> E-Ticket Admit Pass
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.7rem',
                margin: 0,
              }}
            >
              {show.movieTitle}
            </h2>
          </div>
          <span className={`status-badge status-${booking.status}`}>
            {booking.status}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 14,
            marginTop: 18,
          }}
        >
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
              Theater & Screen
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <MapPin size={14} color="#e2b45a" />
              <strong>{show.theaterName}</strong>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
              {show.screenName} • {show.cityName}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
              Date & Time
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Calendar size={14} color="#e2b45a" />
              <strong>{formatShowDate(show.startTime)}</strong>
            </div>
            <div
              className="mono"
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', color: 'var(--gold-bright)', marginTop: 2 }}
            >
              <Clock size={14} />
              {formatShowTime(show.startTime)}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
              Seats ({booking.seatLabels?.length || 0})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {(booking.seatLabels || []).map((label) => (
                <span key={label} className="chip chip-gold mono">
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="ticket-bottom">
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
            Total Paid
          </div>
          <div className="mono" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--gold-bright)' }}>
            {formatCurrency(booking.totalAmount)}
          </div>
          {booking.paymentRef && (
            <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 4 }}>
              Ref: {booking.paymentRef}
            </div>
          )}
        </div>
        <BarcodePattern code={booking.bookingCode} />
      </div>
    </article>
  );
}
