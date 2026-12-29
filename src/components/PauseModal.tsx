import { Map, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { AirportStage } from '../game/types';
import { CountryFlag } from './CountryFlag';

interface PauseModalProps {
  airport: AirportStage;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onBoard: () => void;
}

export function PauseModal({
  airport,
  onResume,
  onRestart,
  onSettings,
  onBoard,
}: PauseModalProps) {
  return (
    <div className="modal-backdrop">
      <div className="modal-card compact-card">
        <div className="pause-head">
          <CountryFlag flag={airport.flag} size={28} />
          <div>
            <h2>SHIFT PAUSED</h2>
            <p>{airport.city} · {airport.airportName}</p>
          </div>
        </div>

        <div className="modal-stack">
          <button className="toy-btn toy-btn-primary full" onClick={onResume}>
            <Play size={18} fill="currentColor" />
            <span>RESUME SHIFT</span>
          </button>
          <button className="toy-btn toy-btn-secondary full" onClick={onRestart}>
            <RotateCcw size={18} />
            <span>RESTART SHIFT</span>
          </button>
          <button className="toy-btn toy-btn-secondary full" onClick={onSettings}>
            <SlidersHorizontal size={18} />
            <span>SETTINGS</span>
          </button>
          <button className="toy-btn toy-btn-secondary full" onClick={onBoard}>
            <Map size={18} />
            <span>DEPARTURES BOARD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
