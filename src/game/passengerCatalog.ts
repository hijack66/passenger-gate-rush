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
  // Normal diverse international travelers — every single one has a real 4-frame walk cycle!
  { id: 'w0', url: 'walk/w0', kind: 'normal', label: 'Executive', speedMult: 1.04, scale: 1.0 },
  { id: 'w1', url: 'walk/w1', kind: 'normal', label: 'Backpacker', speedMult: 1.06, scale: 1.0 },
  { id: 'w2', url: 'walk/w2', kind: 'normal', label: 'Tourist', speedMult: 0.96, scale: 1.0 },
  { id: 'w3', url: 'walk/w3', kind: 'normal', label: 'Jetsetter', speedMult: 1.02, scale: 1.04 },
  { id: 'w8', url: 'walk/w8', kind: 'normal', label: 'Traveler', speedMult: 1.0, scale: 1.04 },
  { id: 'w9', url: 'walk/w9', kind: 'normal', label: 'Merchant', speedMult: 0.98, scale: 1.02 },

  // Special archetypes — also full 4-frame walk cycles!
  { id: 'w4', url: 'walk/w4', kind: 'vip', label: 'VIP Star', speedMult: 1.08, scale: 1.04 },
  { id: 'w5', url: 'walk/w5', kind: 'crew_flight', label: 'Captain', speedMult: 1.08, scale: 1.04 },
  { id: 'w6', url: 'walk/w6', kind: 'crew_flight', label: 'Flight Attendant', speedMult: 1.06, scale: 1.02 },
  { id: 'w5_bg', url: 'walk/w5', kind: 'crew', label: 'Transit Captain', speedMult: 1.05, scale: 1.02 },
  { id: 'w6_bg', url: 'walk/w6', kind: 'crew', label: 'Terminal Staff', speedMult: 1.04, scale: 1.0 },
  { id: 'w7', url: 'walk/w7', kind: 'lost', label: 'Late Pass Flyer', speedMult: 0.92, scale: 1.02 },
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
