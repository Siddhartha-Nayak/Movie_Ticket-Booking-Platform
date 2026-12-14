import { formatCurrency, formatShowDate, formatShowTime } from '../utils/formatters';

const STATUS_LABEL = {
  CONFIRMED: 'Confirmed',
  PENDING: 'Held',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

function BarcodePattern({ code }) {
  const seed = (code || 'CINEVAULT').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bars = Array.from({ length: 28 }, (_, i) => {
    const width = ((seed + i * 17) % 3) + 1;
    const active = (seed + i * 11) % 4 !== 0;
    return { width, active };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          padding: '8px 12px',
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--border-subtle)',
          borderRadius: 6,
        }}
      >
        {bars.map((bar, idx) => (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              width: bar.width * 2,
              height: 40,
              backgroundColor: bar.active ? '#121316' : 'transparent',
            }}
          />
        ))}
      </div>
      <span className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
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
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
              Admit pass
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28,
                fontWeight: 600,
                lineHeight: 1.15,
                margin: 0,
              }}
            >
              {show.movieTitle}
            </h2>
          </div>
          <span className={`status-badge status-${booking.status}`}>
            <span className="status-dot" />
            {STATUS_LABEL[booking.status] || booking.status}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
              Theater
            </div>
            <div style={{ fontWeight: 500 }}>{show.theaterName}</div>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {show.screenName} · {show.cityName}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
              Showtime
            </div>
            <div style={{ fontWeight: 500 }}>{formatShowDate(show.startTime)}</div>
            <div className="mono" style={{ fontSize: 13, color: 'var(--accent)', marginTop: 2 }}>
              {formatShowTime(show.startTime)}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 8 }}>
              Seats ({booking.seatLabels?.length || 0})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(booking.seatLabels || []).map((label) => (
                <span key={label} className="stamp stamp-accent">
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="ticket-bottom">
        <div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
            Total paid
          </div>
          <div className="mono" style={{ fontSize: 24, fontWeight: 500, color: 'var(--ink-primary)' }}>
            {formatCurrency(booking.totalAmount)}
          </div>
          {booking.paymentRef && (
            <div className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
              Ref {booking.paymentRef}
            </div>
          )}
        </div>
        <BarcodePattern code={booking.bookingCode} />
      </div>
    </article>
  );
}
