import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Compass,
  Eye,
  LayoutGrid,
  Lightbulb,
  X,
} from 'lucide-react';
import { SEAT_MAP, TIER_META } from '../../theatre/layout';
import { useTheatreStore } from '../../store/useTheatreStore';

export function TheatreHUD() {
  const cameraMode = useTheatreStore((s) => s.cameraMode);
  const selectedSeatIds = useTheatreStore((s) => s.selectedSeatIds);
  const activeSeatId = useTheatreStore((s) => s.activeSeatId);
  const hoveredSeatId = useTheatreStore((s) => s.hoveredSeatId);
  const houseLightsOn = useTheatreStore((s) => s.houseLightsOn);
  const bookingModalOpen = useTheatreStore((s) => s.bookingModalOpen);

  const setCameraMode = useTheatreStore((s) => s.setCameraMode);
  const toggleHouseLights = useTheatreStore((s) => s.toggleHouseLights);
  const focusSeatPerspective = useTheatreStore((s) => s.focusSeatPerspective);
  const removeSeat = useTheatreStore((s) => s.removeSeat);
  const clearSelection = useTheatreStore((s) => s.clearSelection);
  const setBookingModalOpen = useTheatreStore((s) => s.setBookingModalOpen);

  const [confirmedOrder, setConfirmedOrder] = useState(false);

  const hoveredSeat = hoveredSeatId ? SEAT_MAP[hoveredSeatId] : null;
  const isSeatViewing = cameraMode === 'my-seat';

  const totalPrice = selectedSeatIds.reduce((sum, id) => {
    const s = SEAT_MAP[id];
    return sum + (s ? s.price : 0);
  }, 0);

  return (
    <>
      <div className="hud-layer">
        {/* TOP ROW (hidden while viewing from a seat) */}
        {!isSeatViewing ? (
          <div className="hud-top-row">
            {/* Top-Left: Borderless Editorial Screening Header + Live Hover Inspector */}
            <div className="hud-interactive">
              <div className="screening-header">
                <span className="screening-title">Horizon of Glass</span>
                <span className="screening-meta">
                  <span>Hall 01</span>
                  <span className="meta-slash">/</span>
                  <span>IMAX Laser</span>
                  <span className="meta-slash">/</span>
                  <span>19:45</span>
                </span>
              </div>

              {hoveredSeat && (
                <div className="seat-inspector surface-elevated">
                  <span
                    className="inspector-accent-bar"
                    style={{
                      background: selectedSeatIds.includes(hoveredSeat.id)
                        ? '#10b981'
                        : TIER_META[hoveredSeat.tier].accentHex,
                    }}
                  />
                  <div className="inspector-code">{hoveredSeat.id}</div>
                  <div className="inspector-body">
                    <div className="inspector-primary">
                      <span>
                        {hoveredSeat.tierLabel} · ${hoveredSeat.price}
                      </span>
                      <span
                        className="inspector-status"
                        style={{
                          color: selectedSeatIds.includes(hoveredSeat.id)
                            ? '#34d399'
                            : '#a1a1aa',
                        }}
                      >
                        {selectedSeatIds.includes(hoveredSeat.id) ? 'Selected' : 'Available'}
                      </span>
                    </div>
                    <div className="inspector-secondary">
                      {hoveredSeat.comfortRating} · {hoveredSeat.distanceToScreen}m ·{' '}
                      {hoveredSeat.viewingAngleDeg}°
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right: Standalone Lighting Toggle */}
            <button
              type="button"
              className={`toolbar-btn surface-panel hud-interactive ${houseLightsOn ? 'active' : ''}`}
              style={{ padding: '7px 12px', borderRadius: 999 }}
              onClick={toggleHouseLights}
              title="Toggle auditorium lighting"
            >
              <Lightbulb size={13} />
              <span>{houseLightsOn ? 'Lights on' : 'Lights off'}</span>
            </button>
          </div>
        ) : (
          <div className="hud-top-row" />
        )}

        {/* BOTTOM ROW */}
        <div className="hud-bottom-row">
          {/* Bottom-Left: Subtle Interaction Caption */}
          <div className="bottom-left-slot">
            {!isSeatViewing && (
              <span className="controls-caption">
                Drag to orbit · Scroll to zoom · Click any seat
              </span>
            )}
          </div>

          {/* Bottom-Center: Seat View Bar & Camera Controls */}
          <div className="bottom-center-dock hud-interactive">
            {selectedSeatIds.length > 0 && (
              <div className="seat-perspectives-bar surface-elevated">
                <span className="perspectives-label">Seat view</span>
                <div className="seat-chip-group">
                  {selectedSeatIds.map((id) => {
                    const isFocused = cameraMode === 'my-seat' && activeSeatId === id;
                    return (
                      <div
                        key={id}
                        role="button"
                        tabIndex={0}
                        className={`seat-chip ${isFocused ? 'active' : ''}`}
                        onClick={() => focusSeatPerspective(id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            focusSeatPerspective(id);
                          }
                        }}
                        title={`View from seat ${id}`}
                      >
                        <span>{id}</span>
                        <button
                          type="button"
                          className="seat-chip-remove"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSeat(id);
                          }}
                          aria-label={`Remove seat ${id}`}
                        >
                          <X size={10} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="camera-switcher-wrap">
              {!isSeatViewing && (
                <div className="camera-switcher surface-elevated">
                  <button
                    type="button"
                    className={`mode-btn ${cameraMode === 'overview' ? 'active' : ''}`}
                    onClick={() => setCameraMode('overview')}
                  >
                    <LayoutGrid size={13} />
                    <span>Overview</span>
                  </button>
                  <button
                    type="button"
                    className={`mode-btn ${cameraMode === 'explore' ? 'active' : ''}`}
                    onClick={() => setCameraMode('explore')}
                  >
                    <Compass size={13} />
                    <span>Explore</span>
                  </button>
                  <button
                    type="button"
                    className="mode-btn"
                    onClick={() => setCameraMode('my-seat')}
                    disabled={selectedSeatIds.length === 0}
                    title={
                      selectedSeatIds.length === 0
                        ? 'Select a seat first'
                        : 'View from selected seat'
                    }
                  >
                    <Eye size={13} />
                    <span>
                      My seat{activeSeatId && selectedSeatIds.length > 0 ? ` · ${activeSeatId}` : ''}
                    </span>
                  </button>
                </div>
              )}

              {cameraMode !== 'overview' && (
                <button
                  type="button"
                  className="overview-return-btn"
                  onClick={() => setCameraMode('overview')}
                >
                  <ArrowLeft size={13} />
                  <span>Back to 3D Overview</span>
                </button>
              )}
            </div>
          </div>

          {/* Bottom-Right: Minimal Ticket Dock */}
          <div className="bottom-right-slot">
            {!isSeatViewing && (
              <div className="summary-card surface-elevated hud-interactive">
                <div className="summary-header">
                  <span className="summary-title">
                    Your seats · {selectedSeatIds.length}
                  </span>
                  {selectedSeatIds.length > 0 && (
                    <button type="button" className="summary-clear" onClick={clearSelection}>
                      Clear
                    </button>
                  )}
                </div>

                {selectedSeatIds.length === 0 ? (
                  <div className="summary-empty-copy">
                    Select any seat in the 3D auditorium to inspect the view and reserve.
                  </div>
                ) : (
                  <div className="summary-seats-list">
                    {selectedSeatIds.map((id) => {
                      const seat = SEAT_MAP[id];
                      if (!seat) return null;
                      return (
                        <span
                          key={id}
                          className="summary-seat-tag"
                          onClick={() => focusSeatPerspective(id)}
                          title={`Preview from ${id}`}
                        >
                          <span
                            className="summary-seat-dot"
                            style={{ background: TIER_META[seat.tier].accentHex }}
                          />
                          {id} · ${seat.price}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="summary-footer">
                  <div>
                    <div className="summary-total-label">Total</div>
                    <div className="summary-total-value">${totalPrice}</div>
                  </div>
                  <button
                    type="button"
                    className="checkout-btn"
                    disabled={selectedSeatIds.length === 0}
                    onClick={() => {
                      setConfirmedOrder(false);
                      setBookingModalOpen(true);
                    }}
                  >
                    Reserve
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Minimal Reservation Modal */}
      {bookingModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setBookingModalOpen(false)}
        >
          <div
            className="modal-card surface-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {confirmedOrder && <Check size={16} color="#10b981" />}
                <h2
                  style={{
                    margin: 0,
                    fontSize: 15,
                    fontWeight: 600,
                    color: '#f5f3ef',
                  }}
                >
                  {confirmedOrder ? 'Reservation confirmed' : 'Confirm seats'}
                </h2>
              </div>
              <button
                type="button"
                className="seat-chip-remove"
                style={{ width: 22, height: 22, opacity: 0.7 }}
                onClick={() => setBookingModalOpen(false)}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ fontSize: 12, color: '#a1a1aa' }}>
              Horizon of Glass · Hall 01 · 19:45
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {selectedSeatIds.map((id) => {
                const s = SEAT_MAP[id];
                if (!s) return null;
                return (
                  <div
                    key={id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      fontSize: 12,
                      color: '#f5f3ef',
                    }}
                  >
                    <span>
                      Seat {s.id} · <span style={{ color: '#a1a1aa' }}>{s.tierLabel}</span>
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11.5,
                      }}
                    >
                      ${s.price}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 10,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              <span style={{ color: '#a1a1aa', fontSize: 12 }}>Total</span>
              <span
                style={{
                  fontSize: 17,
                  fontWeight: 600,
                  color: '#f5f3ef',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                ${totalPrice}
              </span>
            </div>

            {confirmedOrder ? (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 8,
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.28)',
                  color: '#a7f3d0',
                  fontSize: 12,
                }}
              >
                Seats {selectedSeatIds.join(', ')} reserved.
              </div>
            ) : (
              <button
                type="button"
                className="checkout-btn"
                style={{ width: '100%', padding: '10px 14px', fontSize: 12 }}
                onClick={() => setConfirmedOrder(true)}
              >
                Complete reservation · ${totalPrice}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
