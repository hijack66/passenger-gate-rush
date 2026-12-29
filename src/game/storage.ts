import { AIRPORTS } from './stages';
import type { SaveData, Settings, StageResult } from './types';

const STORAGE_KEY = 'gate_rush_nmb_v1';

export const DEFAULT_SETTINGS: Settings = {
  sfxEnabled: true,
  musicEnabled: true,
  colorblindShapes: false,
  reduceMotion: false,
};

export function createInitialSave(): SaveData {
  return {
    playerName: '',
    unlockedStage: 1,
    coins: 0,
    xp: 0,
    endlessBestScore: 0,
    totalBoarded: 0,
    stages: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName.slice(0, 22) : '',
      unlockedStage: Math.max(1, Math.min(AIRPORTS.length, Number(parsed.unlockedStage) || 1)),
      coins: Math.max(0, Number(parsed.coins) || 0),
      xp: Math.max(0, Number(parsed.xp) || 0),
      endlessBestScore: Math.max(0, Number(parsed.endlessBestScore) || 0),
      totalBoarded: Math.max(0, Number(parsed.totalBoarded) || 0),
      stages: parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return createInitialSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore quota errors */
  }
}

export function recordStageResult(
  prev: SaveData,
  stageId: string,
  stageNumber: number,
  result: StageResult,
): { save: SaveData; newRecord: boolean; newUnlock: boolean } {
  const next: SaveData = {
    ...prev,
    coins: prev.coins + result.coinsEarned,
    xp: prev.xp + result.xpEarned,
    totalBoarded: prev.totalBoarded + result.telemetry.boarded,
    stages: { ...prev.stages },
  };

  let newRecord = false;
  let newUnlock = false;

  if (result.isEndless) {
    if (result.score > prev.endlessBestScore) {
      next.endlessBestScore = result.score;
      newRecord = true;
    }
  } else if (result.won) {
    const existing = prev.stages[stageId];
    const bestScore = Math.max(existing?.bestScore ?? 0, result.score);
    const bestChain = Math.max(existing?.bestChain ?? 0, result.bestChain);
    const stars = Math.max(existing?.stars ?? 0, result.stars);
    if (!existing || result.score > existing.bestScore) newRecord = true;
    next.stages[stageId] = { stars, bestScore, bestChain };

    if (stageNumber >= prev.unlockedStage && stageNumber < AIRPORTS.length) {
      next.unlockedStage = stageNumber + 1;
      newUnlock = true;
    }
  }

  persistSave(next);
  return { save: next, newRecord, newUnlock };
}

export function getRankTitle(xp: number): string {
  if (xp >= 4000) return 'Global Chief Director';
  if (xp >= 2200) return 'Terminal Commander';
  if (xp >= 1200) return 'Senior Gate Captain';
  if (xp >= 550) return 'Lead Boarding Officer';
  if (xp >= 180) return 'Gate Coordinator';
  return 'Junior Gate Agent';
}
