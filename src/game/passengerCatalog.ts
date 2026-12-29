import type { PassengerKind } from './types';

export interface PassengerSpriteSpec {
  id: string;
  url: string; // 4-frame horizontal walk-cycle strip key (e.g. "walk/w0")
  kind: PassengerKind;
  label: string;
  speedMult: number;
  scale: number;
}

export const PASSENGER_SPRITES: PassengerSpriteSpec[] = [
  // 12 diverse Duolingo-style international travelers — every single one has a true 4-frame walk cycle!
  { id: 'w0', url: 'walk/w0', kind: 'normal', label: 'Zari', speedMult: 1.03, scale: 1.0 },
  { id: 'w1', url: 'walk/w1', kind: 'normal', label: 'Vikram', speedMult: 0.99, scale: 1.02 },
  { id: 'w2', url: 'walk/w2', kind: 'normal', label: 'Lily', speedMult: 1.02, scale: 0.99 },
  { id: 'w3', url: 'walk/w3', kind: 'normal', label: 'Eddy', speedMult: 1.07, scale: 1.03 },
  { id: 'w4', url: 'walk/w4', kind: 'normal', label: 'Bea', speedMult: 1.04, scale: 1.0 },
  { id: 'w5', url: 'walk/w5', kind: 'normal', label: 'Oscar', speedMult: 0.96, scale: 1.03 },
  { id: 'w6', url: 'walk/w6', kind: 'normal', label: 'Junior', speedMult: 1.08, scale: 0.94 },
  { id: 'w7', url: 'walk/w7', kind: 'normal', label: 'Grandma Lin', speedMult: 0.94, scale: 0.98 },
  { id: 'w8', url: 'walk/w8', kind: 'normal', label: 'Explorer', speedMult: 1.02, scale: 1.0 },
  { id: 'w9', url: 'walk/w9', kind: 'normal', label: 'Skater', speedMult: 1.06, scale: 1.0 },
  { id: 'w10', url: 'walk/w10', kind: 'normal', label: 'Executive', speedMult: 1.04, scale: 1.01 },
  { id: 'w11', url: 'walk/w11', kind: 'normal', label: 'Hiker', speedMult: 0.98, scale: 1.03 },

  // Special Duolingo archetypes — full 4-frame walk cycles!
  { id: 'w12', url: 'walk/w12', kind: 'vip', label: 'VIP Star', speedMult: 1.08, scale: 1.03 },
  { id: 'w13', url: 'walk/w13', kind: 'lost', label: 'Late Pass Flyer', speedMult: 0.94, scale: 1.0 },
  { id: 'w14', url: 'walk/w14', kind: 'crew_flight', label: 'Captain', speedMult: 1.06, scale: 1.03 },
  { id: 'w15', url: 'walk/w15', kind: 'crew_flight', label: 'Flight Attendant', speedMult: 1.05, scale: 1.01 },
  { id: 'w14_bg', url: 'walk/w14', kind: 'crew', label: 'Transit Captain', speedMult: 1.04, scale: 1.02 },
  { id: 'w15_bg', url: 'walk/w15', kind: 'crew', label: 'Terminal Staff', speedMult: 1.03, scale: 1.0 },
];

const shuffleBags = new Map<PassengerKind, PassengerSpriteSpec[]>();
let lastPickedSpriteId = '';

function refillBag(kind: PassengerKind): PassengerSpriteSpec[] {
  const pool = PASSENGER_SPRITES.filter((p) => p.kind === kind);
  const copy = [...pool];
  // Fisher-Yates shuffle
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Avoid repeating the very last spawned character across bag refills
  if (copy.length > 1 && copy[copy.length - 1].id === lastPickedSpriteId) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  shuffleBags.set(kind, copy);
  return copy;
}

export function pickPassengerSprite(kind: PassengerKind): PassengerSpriteSpec {
  let bag = shuffleBags.get(kind);
  if (!bag || bag.length === 0) {
    bag = refillBag(kind);
  }
  if (bag.length === 0) return PASSENGER_SPRITES[0];
  const picked = bag.pop()!;
  lastPickedSpriteId = picked.id;
  return picked;
}
