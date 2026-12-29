import { useEffect, useState } from 'react';
import { Check, Pencil, Play, SlidersHorizontal, User } from 'lucide-react';
import { audio } from '../game/audio';
import { resolveSpriteUrl } from '../game/spriteAssets';

interface StartScreenProps {
  playerName: string;
  onSaveName: (name: string) => void;
  onOpenSettings: () => void;
  onStart: () => void;
}

const SPARK_CLASSES = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];

export function StartScreen({
  playerName,
  onSaveName,
  onOpenSettings,
  onStart,
}: StartScreenProps) {
  const [editing, setEditing] = useState(!playerName.trim());
  const [draft, setDraft] = useState(playerName);

  useEffect(() => {
    setDraft(playerName);
    if (!playerName.trim()) setEditing(true);
  }, [playerName]);

  useEffect(() => {
    const t1 = window.setTimeout(() => audio.playLuggageBounce(0.7), 490);
    const t2 = window.setTimeout(() => audio.playLuggageBounce(0.35), 820);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const commitName = () => {
    const clean = draft.trim().slice(0, 22);
    onSaveName(clean);
    if (clean) setEditing(false);
  };

  const handleStartClick = () => {
    if (editing) {
      const clean = draft.trim().slice(0, 22);
      onSaveName(clean);
      if (clean) setEditing(false);
    }
    onStart();
  };

  return (
    <div className="start-screen">
      <div className="start-cloud c1" aria-hidden="true" />
      <div className="start-cloud c2" aria-hidden="true" />
      <div className="start-cloud c3" aria-hidden="true" />

      {/* Friendly peeking passenger silhouettes on the start screen horizon */}
      <div className="start-parade" aria-hidden="true">
        <img src={resolveSpriteUrl('icons/w0')} alt="" className="parade-pax p1" />
        <img src={resolveSpriteUrl('icons/w1')} alt="" className="parade-pax p2" />
        <img src={resolveSpriteUrl('icons/w4')} alt="" className="parade-pax p3" />
        <img src={resolveSpriteUrl('icons/w12')} alt="" className="parade-pax p4" />
      </div>

      <div className="start-topbar">
        <button
          id="btn-start-settings"
          className="icon-fab sm"
          onClick={onOpenSettings}
          aria-label="Settings"
        >
          <SlidersHorizontal size={19} />
        </button>
      </div>

      <div className="start-center">
        <div className="start-logo-stack" role="img" aria-label="Passenger Gate Rush">
          <img
            src="./logo-sign.png"
            alt=""
            className="start-logo-sign"
            draggable={false}
          />
          <div className="start-logo-sparks" aria-hidden="true">
            {SPARK_CLASSES.map((s) => (
              <span key={s} className={`start-spark ${s}`} />
            ))}
          </div>
          <img
            src="./logo-text.png"
            alt=""
            className="start-logo-text"
            draggable={false}
          />
        </div>

        <p className="start-tagline">Direct walking travelers to their gates before boarding closes!</p>

        {editing ? (
          <div className="start-name-card">
            <label htmlFor="player-name-input" className="start-name-label">
              <User size={13} />
              <span>Gate Coordinator Name</span>
            </label>
            <div className="start-name-row">
              <input
                id="player-name-input"
                type="text"
                maxLength={22}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName();
                }}
                placeholder="Enter your name..."
                className="start-name-input"
              />
              <button
                type="button"
                className="start-name-save"
                onClick={commitName}
                aria-label="Save name"
              >
                <Check size={18} />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="start-name-pill"
            onClick={() => setEditing(true)}
            title="Edit name"
          >
            <User size={14} />
            <span>{playerName}</span>
            <Pencil size={13} className="edit-ico" />
          </button>
        )}

        <button
          id="btn-start-play"
          className="toy-btn toy-btn-primary start-play-btn"
          onClick={handleStartClick}
        >
          <Play size={22} fill="currentColor" />
          <span>OPEN TERMINALS</span>
        </button>

        <div className="start-universe-tag">NMB Studios · Luggage Rush Universe</div>
      </div>
    </div>
  );
}
