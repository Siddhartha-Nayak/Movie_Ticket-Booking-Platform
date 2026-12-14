import { useMemo } from 'react';
import { formatCurrency } from '../utils/formatters';

const TIER_ORDER = ['REGULAR', 'PREMIUM', 'VIP'];
const TIER_LABELS = {
  REGULAR: 'Regular',
  PREMIUM: 'Premium',
  VIP: 'VIP recliner',
};

export function SeatMap({ seats, selectedIds, onToggleSeat }) {
  const groupedByTier = useMemo(() => {
    const tiers = {};
    seats.forEach((seat) => {
      if (!tiers[seat.tier]) tiers[seat.tier] = {};
      if (!tiers[seat.tier][seat.rowLabel]) tiers[seat.tier][seat.rowLabel] = [];
      tiers[seat.tier][seat.rowLabel].push(seat);
    });

    return TIER_ORDER.filter((tier) => tiers[tier]).map((tier) => {
      const rows = Object.entries(tiers[tier])
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([rowLabel, rowSeats]) => ({
          rowLabel,
          seats: rowSeats.sort((a, b) => a.seatNumber - b.seatNumber),
        }));
      const price = rows[0]?.seats[0]?.price || 0;
      return { tier, label: TIER_LABELS[tier] || tier, price, rows };
    });
  }, [seats]);

  return (
    <div>
      <div className="screen-arc-wrap">
        <div className="screen-arc" />
        <span className="screen-label">Screen</span>
      </div>

      {groupedByTier.map(({ tier, label, price, rows }) => (
        <div key={tier} className="seat-tier-section">
          <div className="seat-tier-header">
            <span>{label}</span>
            <span className="mono">{formatCurrency(price)}</span>
          </div>

          {rows.map(({ rowLabel, seats: rowSeats }) => {
            const mid = Math.floor(rowSeats.length / 2);
            return (
              <div key={rowLabel} className="seat-row">
                <span className="seat-row-label">{rowLabel}</span>
                {rowSeats.map((seat, idx) => {
                  const isSelected = selectedIds.includes(seat.id);
                  const isUnavailable = seat.status === 'BOOKED' || seat.status === 'LOCKED';
                  const className = [
                    'seat-btn',
                    isSelected ? 'selected' : '',
                    seat.status === 'LOCKED' ? 'locked' : '',
                    seat.status === 'BOOKED' ? 'booked' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <span
                      key={seat.id}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    >
                      {idx === mid && <span className="seat-aisle-gap" aria-hidden="true" />}
                      <button
                        type="button"
                        className={className}
                        disabled={isUnavailable}
                        onClick={() => onToggleSeat(seat)}
                        aria-label={`Seat ${seat.label}, ${label}, ${formatCurrency(
                          seat.price
                        )}, ${isSelected ? 'Selected' : seat.status.toLowerCase()}`}
                        title={`${seat.label} · ${label} · ${formatCurrency(seat.price)}`}
                      >
                        {seat.seatNumber}
                      </button>
                    </span>
                  );
                })}
                <span className="seat-row-label">{rowLabel}</span>
              </div>
            );
          })}
        </div>
      ))}

      <div className="seat-legend">
        <span className="legend-item">
          <span
            className="legend-dot"
            style={{
              border: '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
            }}
          />
          Available
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ backgroundColor: 'var(--accent-solid)' }} />
          Selected
        </span>
        <span className="legend-item">
          <span
            className="legend-dot"
            style={{
              border: '1px dashed var(--border-strong)',
              backgroundColor: 'var(--bg-interactive)',
            }}
          />
          Held
        </span>
        <span className="legend-item">
          <span
            className="legend-dot"
            style={{
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-interactive)',
              opacity: 0.4,
            }}
          />
          Booked
        </span>
      </div>
    </div>
  );
}
