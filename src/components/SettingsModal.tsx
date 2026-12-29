import { useState } from 'react';
import { Eye, Music, Sparkles, Trash2, Volume2, X } from 'lucide-react';
import type { Settings } from '../game/types';

interface SettingsModalProps {
  settings: Settings;
  playerName: string;
  onChangeName: (name: string) => void;
  onChange: (next: Settings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  playerName,
  onChangeName,
  onChange,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: keyof Settings) => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card compact-card">
        <div className="settings-head">
          <h2>SETTINGS</h2>
          <button className="icon-fab sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="settings-name">
          <label htmlFor="settings-name-input">Agent Name</label>
          <input
            id="settings-name-input"
            type="text"
            maxLength={22}
            value={playerName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Gate Coordinator"
          />
        </div>

        <div className="settings-list">
          <button className="setting-row" onClick={() => toggle('sfxEnabled')}>
            <span className="sr-left">
              <Volume2 size={18} /> Sound Effects & PA
            </span>
            <span className={`toggle-pill ${settings.sfxEnabled ? 'on' : ''}`}>
              {settings.sfxEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button className="setting-row" onClick={() => toggle('musicEnabled')}>
            <span className="sr-left">
              <Music size={18} /> Ambient Terminal Music
            </span>
            <span className={`toggle-pill ${settings.musicEnabled ? 'on' : ''}`}>
              {settings.musicEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button className="setting-row" onClick={() => toggle('colorblindShapes')}>
            <span className="sr-left">
              <Eye size={18} /> Colorblind Gate Shapes
            </span>
            <span className={`toggle-pill ${settings.colorblindShapes ? 'on' : ''}`}>
              {settings.colorblindShapes ? 'ON' : 'OFF'}
            </span>
          </button>

          <button className="setting-row" onClick={() => toggle('reduceMotion')}>
            <span className="sr-left">
              <Sparkles size={18} /> Reduce Motion
            </span>
            <span className={`toggle-pill ${settings.reduceMotion ? 'on' : ''}`}>
              {settings.reduceMotion ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="settings-danger">
          {!confirmReset ? (
            <button
              className="reset-link"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 size={14} /> Reset Saved Progress
            </button>
          ) : (
            <div className="reset-confirm">
              <span>Reset all stars & coins?</span>
              <button
                className="toy-btn toy-btn-primary sm"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
              >
                Confirm
              </button>
              <button
                className="toy-btn toy-btn-secondary sm"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
