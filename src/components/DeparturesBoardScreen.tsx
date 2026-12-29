import { useMemo, useState } from 'react';
import { Crown, Infinity as InfinityIcon, Lock, Play, SlidersHorizontal, Star, Users } from 'lucide-react';
import { AIRPORTS, REGIONS } from '../game/stages';
import { getRankTitle } from '../game/storage';
import type { RegionId, StageRecord } from '../game/types';
import { CountryFlag } from './CountryFlag';

interface DeparturesBoardScreenProps {
  selectedStage: number;
  unlockedStage: number;
  coins: number;
  xp: number;
  totalBoarded: number;
  endlessBestScore: number;
  stageRecords: Record<string, StageRecord>;
  onSelectStage: (stage: number) => void;
  onOpenAirport: (stage: number) => void;
  onStartEndless: () => void;
  onOpenSettings: () => void;
}

export function DeparturesBoardScreen({
  selectedStage,
  unlockedStage,
  coins,
  xp,
  totalBoarded,
  endlessBestScore,
  stageRecords,
  onSelectStage,
  onOpenAirport,
  onStartEndless,
  onOpenSettings,
}: DeparturesBoardScreenProps) {
  const initialRegion = AIRPORTS[Math.max(0, selectedStage - 1)]?.region ?? 'middle-east';
  const [activeRegion, setActiveRegion] = useState<RegionId>(initialRegion);

  const regionAirports = useMemo(
    () => AIRPORTS.filter((a) => a.region === activeRegion),
    [activeRegion],
  );

  const totalStars = useMemo(
    () => Object.values(stageRecords).reduce((sum, r) => sum + (r.stars || 0), 0),
    [stageRecords],
  );

  const selectedAp = AIRPORTS[Math.max(0, selectedStage - 1)];
  const selectedRec = stageRecords[selectedAp.id];
  const selectedLocked = selectedAp.stage > unlockedStage;

  return (
    <div className="board-screen">
      <div className="start-cloud c1" aria-hidden="true" />
      <div className="start-cloud c2" aria-hidden="true" />

      {/* Top status bar */}
      <header className="board-topbar">
        <div className="board-brand">
          <img src="./logo-sign.png" alt="Gate Rush" className="board-brand-ico" />
          <div>
            <h1 className="board-title">DEPARTURES</h1>
            <span className="board-rank">{getRankTitle(xp)}</span>
          </div>
        </div>

        <div className="board-stats">
          <div className="stat-pill">
            <Star size={14} fill="#ffbf21" color="#c98c04" />
            <span>{totalStars}</span>
          </div>
          <div className="stat-pill">
            <Users size={14} color="#2b82f6" />
            <span>{totalBoarded}</span>
          </div>
          <div className="stat-pill coins">
            <span>🪙 {coins}</span>
          </div>
          <button
            className="icon-fab sm"
            onClick={onOpenSettings}
            aria-label="Settings"
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </header>

      {/* Region / Terminal tabs */}
      <nav className="region-tabs" aria-label="Airport Regions">
        {REGIONS.map((r) => {
          const active = r.id === activeRegion;
          const unlocked = unlockedStage >= r.startStage;
          return (
            <button
              key={r.id}
              className={`region-tab ${active ? 'active' : ''} ${!unlocked ? 'locked' : ''}`}
              onClick={() => setActiveRegion(r.id)}
            >
              <span className="rt-term">{r.terminal}</span>
              <span className="rt-name">{r.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Airport departures grid */}
      <main className="board-grid-wrap">
        <div className="board-grid">
          {regionAirports.map((ap) => {
            const locked = ap.stage > unlockedStage;
            const rec = stageRecords[ap.id];
            const isSelected = ap.stage === selectedStage;
            return (
              <button
                key={ap.id}
                className={`airport-card ${isSelected ? 'selected' : ''} ${locked ? 'locked' : ''} ${ap.isBoss ? 'boss' : ''}`}
                style={{
                  '--ap-a': ap.theme.floorA,
                  '--ap-b': ap.theme.bgBottom,
                } as React.CSSProperties}
                onClick={() => {
                  onSelectStage(ap.stage);
                  if (!locked && isSelected) onOpenAirport(ap.stage);
                }}
              >
                <div className="ac-top">
                  <span className="ac-stage">
                    {ap.isBoss ? (
                      <>
                        <Crown size={12} /> BOSS {ap.stage}
                      </>
                    ) : (
                      `SHIFT ${ap.stage}`
                    )}
                  </span>
                  <span className="ac-gates">{ap.gates.length} GATES</span>
                </div>

                <div className="ac-mid">
                  <CountryFlag flag={ap.flag} size={28} />
                  <div className="ac-city-wrap">
                    <div className="ac-city">{ap.city}</div>
                    <div className="ac-name">{ap.airportName}</div>
                  </div>
                </div>

                <div className="ac-bot">
                  {locked ? (
                    <span className="ac-lock">
                      <Lock size={13} /> Complete Shift {ap.stage - 1}
                    </span>
                  ) : (
                    <div className="ac-stars">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={14}
                          fill={rec && rec.stars >= n ? '#ffbf21' : 'rgba(26,34,56,0.14)'}
                          color={rec && rec.stars >= n ? '#c98c04' : 'transparent'}
                        />
                      ))}
                      {rec && <span className="ac-best">{rec.bestScore.toLocaleString()}</span>}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Bottom launch dock */}
      <footer className="board-dock">
        <div className="dock-info">
          <CountryFlag flag={selectedAp.flag} size={30} />
          <div>
            <div className="dock-city">
              Shift {selectedAp.stage} · {selectedAp.city}
            </div>
            <div className="dock-sub">
              {selectedAp.gates.length} Gates · {selectedAp.totalPassengers} Passengers
              {selectedRec ? ` · Best ${selectedRec.bestScore.toLocaleString()}` : ''}
            </div>
          </div>
        </div>

        <div className="dock-actions">
          <button
            className="toy-btn toy-btn-yellow dock-endless"
            disabled={unlockedStage < 2}
            onClick={onStartEndless}
            title={unlockedStage < 2 ? 'Unlock by clearing Shift 1' : `Best: ${endlessBestScore}`}
          >
            <InfinityIcon size={18} />
            <span>ENDLESS{endlessBestScore > 0 ? ` · ${endlessBestScore}` : ''}</span>
          </button>

          <button
            id="btn-launch-shift"
            className="toy-btn toy-btn-primary dock-play"
            disabled={selectedLocked}
            onClick={() => onOpenAirport(selectedAp.stage)}
          >
            <Play size={18} fill="currentColor" />
            <span>{selectedLocked ? 'LOCKED' : 'ENTER TERMINAL'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
