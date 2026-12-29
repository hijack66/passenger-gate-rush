import type { PassengerKind } from './types';

export interface PassengerSpriteSpec {
  id: string;
  url: string;
  kind: PassengerKind;
  label: string;
  speedMult: number;
  scale: number;
}

export const PASSENGER_SPRITES: PassengerSpriteSpec[] = [
  // Normal diverse international travelers
  { id: 'a0', url: './passengers/a0.png', kind: 'normal', label: 'Executive', speedMult: 1.05, scale: 1.0 },
  { id: 'a1', url: './passengers/a1.png', kind: 'normal', label: 'Backpacker', speedMult: 1.05, scale: 1.0 },
  { id: 'a2', url: './passengers/a2.png', kind: 'normal', label: 'Tourist', speedMult: 0.96, scale: 1.0 },
  { id: 'a3', url: './passengers/a3.png', kind: 'normal', label: 'Grandma', speedMult: 0.85, scale: 0.98 },
  { id: 'a4', url: './passengers/a4.png', kind: 'normal', label: 'Teen Flyer', speedMult: 1.08, scale: 0.98 },
  { id: 'a5', url: './passengers/a5.png', kind: 'normal', label: 'Jetsetter', speedMult: 1.0, scale: 1.0 },
  { id: 'a6', url: './passengers/a6.png', kind: 'normal', label: 'Student', speedMult: 1.04, scale: 0.98 },
  { id: 'c0', url: './passengers/c0.png', kind: 'normal', label: 'Traveler', speedMult: 1.0, scale: 1.0 },
  { id: 'c1', url: './passengers/c1.png', kind: 'normal', label: 'Merchant', speedMult: 0.98, scale: 1.02 },
  { id: 'c2', url: './passengers/c2.png', kind: 'normal', label: 'Explorer', speedMult: 1.02, scale: 1.0 },
  { id: 'c3', url: './passengers/c3.png', kind: 'normal', label: 'Consultant', speedMult: 1.06, scale: 1.0 },
  { id: 'c4', url: './passengers/c4.png', kind: 'normal', label: 'Surfer', speedMult: 1.04, scale: 1.04 },
  { id: 'c6', url: './passengers/c6.png', kind: 'normal', label: 'Golfer', speedMult: 0.98, scale: 1.0 },
  { id: 'c7', url: './passengers/c7.png', kind: 'normal', label: 'Musician', speedMult: 1.06, scale: 1.02 },

  // Special archetypes
  { id: 'a7', url: './passengers/a7.png', kind: 'family', label: 'Dad & Kid', speedMult: 0.88, scale: 1.08 },
  { id: 'c5', url: './passengers/c5.png', kind: 'family', label: 'Mom & Baby', speedMult: 0.9, scale: 1.0 },
  { id: 'b0', url: './passengers/b0.png', kind: 'vip', label: 'VIP Star', speedMult: 1.08, scale: 1.04 },
  { id: 'b1', url: './passengers/b1.png', kind: 'crew', label: 'Captain', speedMult: 1.12, scale: 1.04 },
  { id: 'b2', url: './passengers/b2.png', kind: 'crew', label: 'Cabin Crew', speedMult: 1.1, scale: 1.02 },
  { id: 'b3', url: './passengers/b3.png', kind: 'assist', label: 'Wheelchair', speedMult: 0.78, scale: 1.04 },
  { id: 'b4', url: './passengers/b4.png', kind: 'sleepy', label: 'Sleepyhead', speedMult: 0.9, scale: 1.0 },
  { id: 'b5', url: './passengers/b5.png', kind: 'security', label: 'Shady Flyer', speedMult: 0.96, scale: 1.04 },
  { id: 'b6', url: './passengers/b6.png', kind: 'runner', label: 'Sprinter', speedMult: 1.38, scale: 1.02 },
  { id: 'b7', url: './passengers/b7.png', kind: 'lost', label: 'Lost Tourist', speedMult: 0.92, scale: 1.02 },
];

export function pickPassengerSprite(kind: PassengerKind): PassengerSpriteSpec {
  const pool = PASSENGER_SPRITES.filter((p) => p.kind === kind);
  if (pool.length === 0) return PASSENGER_SPRITES[0];
  return pool[Math.floor(Math.random() * pool.length)];
}
