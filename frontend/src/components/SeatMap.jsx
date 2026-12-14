import { useMemo } from 'react';
import { formatCurrency } from '../utils/formatters';

const TIER_ORDER = ['REGULAR', 'PREMIUM', 'VIP'];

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
      return { tier, price, rows };
    });
  }, [seats]);

  return (
    <div>
      <div className="screen-arc-wrap">
        <div className="screen-arc" />
        <span className="screen-label">ALL EYES THIS WAY • SCREEN</span>
      </div>

      {groupedByTier.map(({ tier, price, rows }) => (
        <div key={tier} className="seat-tier-section">
          <div className="seat-tier-header">
            <span>{tier} TIER</span>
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
                        aria-label={`Seat ${seat.label}, ${seat.tier}, ${formatCurrency(
                          seat.price
                        )}, ${isSelected ? 'Selected' : seat.status}`}
                        title={`${seat.label} • ${seat.tier} • ${formatCurrency(
                          seat.price
                        )} (${seat.status})`}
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
              border: '1px solid rgba(52, 199, 123, 0.5)',
              background: 'rgba(52, 199, 123, 0.12)',
            }}
          />
          Available
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: 'var(--gold)' }} />
          Selected
        </span>
        <span className="legend-item">
          <span
            className="legend-dot"
            style={{
              border: '1px solid rgba(232, 159, 60, 0.55)',
              background: 'rgba(232, 159, 60, 0.2)',
            }}
          />
          Locked (Held)
        </span>
        <span className="legend-item">
          <span
            className="legend-dot"
            style={{
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(255,255,255,0.06)',
            }}
          />
          Booked
        </span>
      </div>
    </div>
  );
}
