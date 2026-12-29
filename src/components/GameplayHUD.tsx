import { Flame, Pause, ShieldAlert, Users, Zap } from 'lucide-react';
import type { AirportStage, HudSnapshot } from '../game/types';
import { BoardingPasses } from './BoardingPasses';
import { CountryFlag } from './CountryFlag';
import { ShapeBadge } from './ShapeBadge';

interface GameplayHUDProps {
  hud: HudSnapshot;
  airport: AirportStage;
  colorblindShapes: boolean;
  isInteractive: boolean;
  onPause: () => void;
  onGateTap: (gateId: string) => void;
  onPassengerTap: (id: number) => void;
  onPassengerHover: (id: number | null) => void;
  onSendSecurity: () => void;
  onActivateExpress: () => void;
}

export function GameplayHUD({
  hud,
  airport,
  colorblindShapes,
  isInteractive,
  onPause,
  onGateTap,
  onPassengerTap,
  onPassengerHover,
  onSendSecurity,
  onActivateExpress,
}: GameplayHUDProps) {
  const expressReady = hud.expressCharge >= 1 && !hud.expressActive;

  return (
    <div className={`ui-layer gameplay-hud ${hud.feverActive ? 'fever-mode' : ''}`}>
      {/* Top Bar */}
      <div className="hud-topbar ui-interactive">
        <div className="hud-left-cluster">
          <button
            id="btn-hud-pause"
            className="icon-fab sm"
            onClick={onPause}
            aria-label="Pause"
          >
            <Pause size={18} />
          </button>

          <div className="hud-city-pill">
            <CountryFlag flag={airport.flag} size={18} />
            <span>{airport.city}</span>
          </div>

          <BoardingPasses
            passesLeft={hud.passesLeft}
            rippingIndex={hud.rippingPassIndex}
          />
        </div>

        <div className="hud-center-cluster">
          <div className="hud-progress-wrap">
            <div className="hud-progress-bar">
              <div
                className="hud-progress-fill"
                style={{ width: `${Math.round(hud.progress * 100)}%` }}
              />
            </div>
            <div className="hud-progress-meta">
              <span>
                {hud.isEndless
                  ? `${hud.boarded} boarded`
                  : `${hud.processed}/${hud.totalPassengers}`}
              </span>
              <span className={`hud-queue-badge ${hud.crowded ? 'crowded' : ''}`}>
                <Users size={11} /> Queue {hud.queueCount}/{hud.queueCapacity}
              </span>
            </div>
          </div>
        </div>

        <div className="hud-right-cluster">
          {hud.chain >= 2 && (
            <div className={`hud-chain-pill ${hud.feverActive ? 'fever' : ''}`}>
              <Flame size={14} />
              <span>×{hud.chain}</span>
            </div>
          )}
          <div className="hud-score-pill">
            <span className="hs-label">SCORE</span>
            <span className="hs-val">{hud.score.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Live Mini Departures Board (top-left below bar) */}
      <div className="mini-dep-board" aria-label="Live Departures Board">
        <div className="mdb-head">✈ DEPARTURES</div>
        {hud.departures.map((row) => (
          <div key={row.gate} className={`mdb-row ${row.status !== 'boarding' ? 'dim' : ''}`}>
            <span className="mdb-gate" style={{ background: row.color }}>
              {row.gate}
            </span>
            <span className="mdb-flight">{row.flight}</span>
            <span className="mdb-city">{row.city}</span>
            <span className={`mdb-status ${row.status}`}>
              {row.status === 'boarding'
                ? 'BOARD'
                : row.status === 'departing'
                  ? 'TAKEOFF'
                  : row.status === 'delayed'
                    ? 'DELAY'
                    : 'NEXT'}
            </span>
          </div>
        ))}
      </div>

      {/* Center Status Banner (FEVER, FINAL BOARDING, GATE CHANGE, etc.) */}
      {hud.bannerText && (
        <div className={`hud-banner tone-${hud.bannerTone ?? 'normal'}`}>
          {hud.bannerText}
        </div>
      )}

      {/* Projected 3D Gate Signs (clickable!) */}
      {hud.gateSigns.map((g) => (
        <button
          key={g.gateId}
          type="button"
          className={`gate-sign-btn side-${g.side} status-${g.status} ${g.pulseRight ? 'pulse-right' : ''} ${g.pulseWrong ? 'pulse-wrong' : ''} ${g.flipping ? 'flipping' : ''} ${g.hovered ? 'hovered' : ''}`}
          style={{
            left: `${g.x}px`,
            top: `${g.y}px`,
            '--gate-col': g.color,
            '--gate-dark': g.darkColor,
            '--gate-text': g.textColor,
          } as React.CSSProperties}
          disabled={!isInteractive}
          onClick={() => onGateTap(g.gateId)}
        >
          <div className="gs-top">
            <span className="gs-code">{g.label}</span>
            <span className="gs-flight">{g.flight}</span>
            <span className="gs-hotkey">{g.hotkey}</span>
          </div>

          <div className="gs-mid">
            {colorblindShapes && <ShapeBadge shape={g.shape} size={13} />}
            <CountryFlag flag={g.flag} size={18} />
            <span className="gs-city">{g.city}</span>
          </div>

          <div className="gs-seats" aria-label={`${g.seatsFilled} of ${g.seatsTotal} seats`}>
            {g.status === 'departing' ? (
              <span className="gs-status-pill">✈ TAKING OFF!</span>
            ) : g.status === 'arriving' ? (
              <span className="gs-status-pill">NEW FLIGHT…</span>
            ) : g.status === 'delayed' ? (
              <span className="gs-status-pill delayed">⏳ DELAYED</span>
            ) : (
              Array.from({ length: g.seatsTotal }, (_, idx) => (
                <span
                  key={idx}
                  className={`seat-dot ${idx < g.seatsFilled ? 'filled' : ''}`}
                />
              ))
            )}
          </div>
        </button>
      ))}

      {/* Projected Passenger Destination Bubbles (clean above-head card on hover/active; compact chip otherwise) */}
      {hud.tags.map((tag) => {
        if (!tag.visible) return null;
        return (
          <button
            key={tag.id}
            type="button"
            className={`pax-tag kind-${tag.kind} ${tag.expanded ? 'expanded' : 'compact'} ${tag.selected ? 'selected' : ''} ${tag.hovered ? 'hovered' : ''} ${!tag.revealed ? 'hidden-pass' : ''} mood-${tag.mood}`}
            style={{
              left: `${tag.x}px`,
              top: `${tag.y}px`,
              transform: `translate(-50%, -100%) scale(${tag.scale})`,
              '--tag-col':
                !tag.revealed
                  ? '#8a4df5'
                  : tag.format === 'flight' || tag.format === 'flag'
                    ? '#1b1f3e'
                    : tag.color,
              '--tag-text':
                !tag.revealed || tag.format === 'flight' || tag.format === 'flag'
                  ? '#ffffff'
                  : tag.textColor,
            } as React.CSSProperties}
            disabled={!isInteractive}
            onClick={() => onPassengerTap(tag.id)}
            onMouseEnter={() => onPassengerHover(tag.id)}
            onMouseLeave={() => onPassengerHover(null)}
          >
            {tag.expanded && tag.kind === 'vip' && <span className="pt-crown">★ VIP 2×</span>}
            {tag.expanded && tag.kind === 'crew_flight' && (
              <span className="pt-badge crew">✈ FLIGHT CREW</span>
            )}

            <div className="pt-main">
              {!tag.expanded ? (
                /* Super-clean compact non-overlapping indicator — hover or tap to expand! */
                !tag.revealed ? (
                  <span className="pt-mini">?</span>
                ) : tag.kind === 'crew' ? (
                  <span className="pt-mini">✈</span>
                ) : (
                  <CountryFlag flag={tag.flag} size={15} />
                )
              ) : !tag.revealed ? (
                <span className="pt-special">⏳ CHECKING PASS…</span>
              ) : tag.kind === 'crew' ? (
                <span className="pt-special">✈ STAFF · TAP TO CLEAR</span>
              ) : tag.format === 'flight' ? (
                <span className="pt-flight-only">✈ {tag.flight}</span>
              ) : tag.format === 'flag' ? (
                <>
                  <CountryFlag flag={tag.flag} size={17} />
                  <span className="pt-flight-only">{tag.flight}</span>
                </>
              ) : (
                <>
                  {colorblindShapes && <ShapeBadge shape={tag.shape} size={12} />}
                  <CountryFlag flag={tag.flag} size={16} />
                  <span className="pt-city">{tag.city}</span>
                </>
              )}
            </div>

            {tag.expanded && tag.state === 'queue' && tag.kind !== 'crew' && (
              <div className="pt-patience-track">
                <div
                  className={`pt-patience-fill mood-${tag.mood}`}
                  style={{ width: `${Math.round(tag.patience * 100)}%` }}
                />
              </div>
            )}
          </button>
        );
      })}

      {/* Passport Control / Security Button at bottom */}
      {hud.securityAnchor && (
        <button
          type="button"
          className={`security-desk-btn ui-interactive ${hud.securityPending ? 'alert' : ''}`}
          style={{
            left: `${hud.securityAnchor.x}px`,
            top: `${hud.securityAnchor.y}px`,
          }}
          disabled={!isInteractive}
          onClick={onSendSecurity}
        >
          <ShieldAlert size={16} />
          <span>PASSPORT CONTROL</span>
          <span className="sec-key">SPACE</span>
        </button>
      )}

      {/* Thumb-Friendly Mobile Bottom Gate Bar (visible on phones <=720px alongside 3D tapping & swiping) */}
      <div className="mobile-gate-dock ui-interactive" aria-label="Quick Gate Controls">
        <div className={`mgd-grid cols-${Math.min(3, Math.max(2, hud.gateSigns.length))}`}>
          {hud.gateSigns.map((g) => (
            <button
              key={g.gateId}
              type="button"
              className={`mgd-btn status-${g.status} ${g.pulseRight ? 'pulse-right' : ''} ${g.pulseWrong ? 'pulse-wrong' : ''}`}
              style={{
                '--gate-col': g.color,
                '--gate-dark': g.darkColor,
                '--gate-text': g.textColor,
              } as React.CSSProperties}
              disabled={!isInteractive}
              onClick={() => onGateTap(g.gateId)}
            >
              <span className="mgd-code">{g.label}</span>
              <CountryFlag flag={g.flag} size={17} />
              <span className="mgd-city">{g.city}</span>
              <span className="mgd-seats">
                {g.seatsFilled}/{g.seatsTotal}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Express Lane Power-Up Button (bottom-right) */}
      <button
        type="button"
        id="btn-express-lane"
        className={`express-fab ui-interactive ${expressReady ? 'ready' : ''} ${hud.expressActive ? 'active' : ''}`}
        disabled={!isInteractive || !expressReady}
        onClick={onActivateExpress}
        title="Express Lane: Sprint & Calm Queue (Shift)"
      >
        <Zap size={20} fill={expressReady || hud.expressActive ? 'currentColor' : 'none'} />
        <div className="ef-text">
          <span className="ef-label">
            {hud.expressActive ? 'EXPRESS!' : expressReady ? 'EXPRESS READY' : 'EXPRESS'}
          </span>
          <div className="ef-bar">
            <div
              className="ef-fill"
              style={{
                width: `${Math.round((hud.expressActive ? hud.expressLeft : hud.expressCharge) * 100)}%`,
              }}
            />
          </div>
        </div>
      </button>

      {/* Floating Score / Bonus Popups */}
      {hud.popups.map((pop) => (
        <div
          key={pop.id}
          className="hud-popup"
          style={{ left: `${pop.x}px`, top: `${pop.y}px`, color: pop.color }}
        >
          <span className="hp-main">{pop.text}</span>
          {pop.subtext && <span className="hp-sub">{pop.subtext}</span>}
        </div>
      ))}
    </div>
  );
}
