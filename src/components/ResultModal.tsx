import { ArrowRight, Map, Plane, RotateCcw, Star, Trophy } from 'lucide-react';
import { AIRPORTS } from '../game/stages';
import type { AirportStage, StageResult } from '../game/types';
import { ConfettiCanvas } from './ConfettiCanvas';
import { CountryFlag } from './CountryFlag';

interface ResultModalProps {
  airport: AirportStage;
  result: StageResult;
  onRetry: () => void;
  onNext: () => void;
  onBoard: () => void;
}

export function ResultModal({
  airport,
  result,
  onRetry,
  onNext,
  onBoard,
}: ResultModalProps) {
  const hasNext = !airport.isEndless && airport.stage < AIRPORTS.length;

  return (
    <div className="modal-backdrop">
      <ConfettiCanvas active={result.won} />
      <div className={`modal-card result-card ${result.won ? 'won' : 'lost'}`}>
        <div className="res-badge">
          {result.won ? (
            <>
              <Trophy size={16} /> SHIFT COMPLETE!
            </>
          ) : (
            <>
              <Plane size={16} /> {result.reason ?? 'FLIGHTS MISSED'}
            </>
          )}
        </div>

        <h2 className="res-city">
          <CountryFlag flag={airport.flag} size={26} />
          <span>{airport.city}</span>
        </h2>

        {result.won && (
          <div className="res-stars" aria-label={`${result.stars} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                size={32}
                className={`res-star ${n <= result.stars ? 'lit' : ''}`}
                fill={n <= result.stars ? '#ffbf21' : 'rgba(26,34,56,0.12)'}
                color={n <= result.stars ? '#c98c04' : 'transparent'}
              />
            ))}
          </div>
        )}

        <div className="res-score-box">
          <div className="rs-label">
            FINAL SCORE {result.newRecord && <span className="new-rec">NEW BEST!</span>}
          </div>
          <div className="rs-val">{result.score.toLocaleString()}</div>
        </div>

        <div className="res-stats-grid">
          <div className="res-stat">
            <span className="rstat-k">Boarded</span>
            <span className="rstat-v">{result.correct}/{result.total}</span>
          </div>
          <div className="res-stat">
            <span className="rstat-k">Flights Sent</span>
            <span className="rstat-v">✈ {result.telemetry.flightsDeparted}</span>
          </div>
          <div className="res-stat">
            <span className="rstat-k">Best Streak</span>
            <span className="rstat-v">×{result.bestChain}</span>
          </div>
          <div className="res-stat">
            <span className="rstat-k">Earned</span>
            <span className="rstat-v">+{result.coinsEarned}🪙</span>
          </div>
        </div>

        <div className="res-actions">
          {result.won && hasNext && (
            <button id="btn-next-shift" className="toy-btn toy-btn-primary full" onClick={onNext}>
              <span>NEXT AIRPORT</span>
              <ArrowRight size={19} />
            </button>
          )}
          <div className="res-row">
            <button className="toy-btn toy-btn-secondary" onClick={onRetry}>
              <RotateCcw size={17} />
              <span>RETRY</span>
            </button>
            <button className="toy-btn toy-btn-secondary" onClick={onBoard}>
              <Map size={17} />
              <span>DEPARTURES</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
