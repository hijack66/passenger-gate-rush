import { ArrowLeft, Crown, Play, Sparkles, Users } from 'lucide-react';
import { PASSENGER_DESCRIPTIONS, TWIST_DESCRIPTIONS } from '../game/stages';
import type { AirportStage } from '../game/types';
import { CountryFlag } from './CountryFlag';
import { ShapeBadge } from './ShapeBadge';

interface BriefingModalProps {
  airport: AirportStage;
  playerName: string;
  colorblindShapes: boolean;
  onStart: () => void;
  onBack: () => void;
}

export function BriefingModal({
  airport,
  playerName,
  colorblindShapes,
  onStart,
  onBack,
}: BriefingModalProps) {
  const introInfo = airport.introduces ? PASSENGER_DESCRIPTIONS[airport.introduces] : null;
  const twistInfo = airport.twist !== 'none' ? TWIST_DESCRIPTIONS[airport.twist] : null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card briefing-card">
        <div className="modal-header">
          <button className="icon-fab sm" onClick={onBack} aria-label="Back to Departures">
            <ArrowLeft size={18} />
          </button>
          <div className="briefing-title-wrap">
            <div className="briefing-eyebrow">
              {airport.isEndless ? (
                'ENDLESS CONCOURSE'
              ) : airport.isBoss ? (
                <>
                  <Crown size={13} /> BOSS SHIFT · STAGE {airport.stage}
                </>
              ) : (
                `SHIFT ${airport.stage} BRIEFING`
              )}
            </div>
            <h2 className="briefing-city">
              <CountryFlag flag={airport.flag} size={26} />
              <span>{airport.city}</span>
            </h2>
            <p className="briefing-sub">
              {airport.airportName}
              {playerName ? ` · Agent ${playerName}` : ''}
            </p>
          </div>
        </div>

        {/* Active gates preview */}
        <div className="briefing-section">
          <div className="bs-label">
            <span>ACTIVE DEPARTURE GATES ({airport.gates.length})</span>
            <span className="bs-meta">
              <Users size={13} />{' '}
              {airport.isEndless ? 'Endless' : `${airport.totalPassengers} travelers`}
            </span>
          </div>
          <div className="gate-chips">
            {airport.gates.map((g, idx) => {
              const dest = airport.destinations[idx % airport.destinations.length];
              return (
                <div
                  key={g.id}
                  className="gate-chip"
                  style={{ background: g.color, color: g.textColor }}
                >
                  <span className="gc-id">{g.label}</span>
                  {colorblindShapes && <ShapeBadge shape={g.shape} size={13} />}
                  <CountryFlag flag={dest.flag} size={16} />
                  <span>{dest.city}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Newly introduced passenger type */}
        {introInfo && (
          <div className="briefing-callout" style={{ borderColor: introInfo.color }}>
            <img src={introInfo.sprite} alt={introInfo.title} className="callout-sprite" />
            <div className="callout-body">
              <div className="callout-head">
                <span className="callout-badge" style={{ background: introInfo.color }}>
                  NEW · {introInfo.badge}
                </span>
                <strong>{introInfo.title}</strong>
              </div>
              <p>{introInfo.text}</p>
            </div>
          </div>
        )}

        {/* Regional terminal twist */}
        {twistInfo && (
          <div className="briefing-twist" style={{ borderColor: twistInfo.color }}>
            <Sparkles size={16} color={twistInfo.color} />
            <div>
              <span className="twist-badge" style={{ background: twistInfo.color }}>
                {twistInfo.badge}
              </span>{' '}
              <strong>{twistInfo.title}:</strong> {twistInfo.text}
            </div>
          </div>
        )}

        <div className="briefing-tips">
          Tap a <strong>Gate</strong> (or press <strong>1–{airport.gates.length}</strong> / swipe
          left–right) to direct passengers. Tap any traveler to select, wake, or check their map!
        </div>

        <button id="btn-open-gates" className="toy-btn toy-btn-primary full" onClick={onStart}>
          <Play size={20} fill="currentColor" />
          <span>OPEN GATES!</span>
        </button>
      </div>
    </div>
  );
}
