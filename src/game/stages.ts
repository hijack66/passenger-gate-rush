import { SEEDS } from './airportSeeds';
import { resolveSpriteUrl } from './spriteAssets';
import type {
  AirportStage,
  Destination,
  GateDef,
  PassengerKind,
  PassFormat,
  RegionInfo,
  ShapeKind,
  TerminalTwist,
} from './types';

interface PaletteSwatch {
  color: string;
  darkColor: string;
  textColor: string;
  shape: ShapeKind;
}

// Exact same color & shape palette as Luggage Rush for instant visual family cohesion
export const GATE_SWATCHES: PaletteSwatch[] = [
  { color: '#ef2c56', darkColor: '#b91c40', textColor: '#ffffff', shape: 'circle' },
  { color: '#ffbf21', darkColor: '#c98c04', textColor: '#1f1b2e', shape: 'triangle' },
  { color: '#2b82f6', darkColor: '#1b57bd', textColor: '#ffffff', shape: 'square' },
  { color: '#8a4df5', darkColor: '#612ec2', textColor: '#ffffff', shape: 'star' },
  { color: '#14b885', darkColor: '#0c825d', textColor: '#ffffff', shape: 'diamond' },
  { color: '#ff7a29', darkColor: '#c9500a', textColor: '#ffffff', shape: 'hex' },
];

const GATE_LABELS = ['A1', 'B2', 'C3', 'D4', 'E5', 'F6'];

export const REGIONS: RegionInfo[] = [
  { id: 'middle-east', label: 'Mid East', terminal: 'Terminal 1', startStage: 1, endStage: 6 },
  { id: 'africa', label: 'Africa', terminal: 'Terminal 2', startStage: 7, endStage: 12 },
  { id: 'europe', label: 'Europe', terminal: 'Terminal 3', startStage: 13, endStage: 18 },
  { id: 'americas', label: 'Americas', terminal: 'Terminal 4', startStage: 19, endStage: 24 },
  { id: 'asia-pacific', label: 'Asia-Pac', terminal: 'Terminal 5', startStage: 25, endStage: 30 },
];

const EXTRA_DESTINATIONS: Destination[] = [
  { id: 'paris', city: 'Paris', flag: '🇫🇷' },
  { id: 'tokyo', city: 'Tokyo', flag: '🇯🇵' },
  { id: 'london', city: 'London', flag: '🇬🇧' },
  { id: 'dubai', city: 'Dubai', flag: '🇦🇪' },
  { id: 'rome', city: 'Rome', flag: '🇮🇹' },
  { id: 'seoul', city: 'Seoul', flag: '🇰🇷' },
  { id: 'newyork', city: 'New York', flag: '🇺🇸' },
  { id: 'sydney', city: 'Sydney', flag: '🇦🇺' },
  { id: 'cairo', city: 'Cairo', flag: '🇪🇬' },
  { id: 'istanbul', city: 'Istanbul', flag: '🇹🇷' },
  { id: 'singapore', city: 'Singapore', flag: '🇸🇬' },
  { id: 'madrid', city: 'Madrid', flag: '🇪🇸' },
  { id: 'toronto', city: 'Toronto', flag: '🇨🇦' },
  { id: 'bangkok', city: 'Bangkok', flag: '🇹🇭' },
  { id: 'doha', city: 'Doha', flag: '🇶🇦' },
  { id: 'amsterdam', city: 'Amsterdam', flag: '🇳🇱' },
];

function makeGates(count: number): GateDef[] {
  const n = Math.max(2, Math.min(6, count));
  return Array.from({ length: n }, (_, idx) => {
    const sw = GATE_SWATCHES[idx % GATE_SWATCHES.length];
    return {
      id: GATE_LABELS[idx],
      label: GATE_LABELS[idx],
      color: sw.color,
      darkColor: sw.darkColor,
      textColor: sw.textColor,
      shape: sw.shape,
      side: idx % 2 === 0 ? 'left' : 'right',
      row: Math.floor(idx / 2),
    };
  });
}

function buildDestinationPool(seedDests: Destination[], excludeCity: string): Destination[] {
  const seen = new Set<string>([excludeCity.toLowerCase()]);
  const out: Destination[] = [];
  for (const d of seedDests) {
    if (!seen.has(d.city.toLowerCase())) {
      seen.add(d.city.toLowerCase());
      out.push(d);
    }
  }
  for (const d of EXTRA_DESTINATIONS) {
    if (out.length >= 10) break;
    if (!seen.has(d.city.toLowerCase())) {
      seen.add(d.city.toLowerCase());
      out.push(d);
    }
  }
  return out;
}

const INTRO_BY_STAGE: Record<number, Exclude<PassengerKind, 'normal'>> = {
  1: 'crew',
  2: 'vip',
  3: 'lost',
};

export const AIRPORTS: AirportStage[] = SEEDS.map((s, idx) => {
  const stage = idx + 1;
  const t = idx / (SEEDS.length - 1); // 0..1
  const isBoss = stage % 6 === 0;

  // Smooth gate ramp: 2 gates (1–3), 3 gates (4–5), 4 gates (6–12), 5 gates (13–18), 6 gates (19–30)
  const gateCount =
    stage <= 3 ? 2 : stage <= 5 ? 3 : stage <= 12 ? 4 : stage <= 18 ? 5 : 6;

  const totalPassengers = Math.round(12 + t * 22) + (isBoss ? 4 : 0); // 12 → 38
  const baseInterval = 3.55 - t * 1.65; // 3.55s → 1.90s (relaxed, fair ramp)
  const spawnInterval = Number((isBoss ? baseInterval * 0.94 : baseInterval).toFixed(2));
  const walkSpeed = Number((1.55 + t * 1.6).toFixed(2)); // 1.55 → 3.15 (natural, readable walking speed!)
  const patience = Number((5.5 - t * 2.1).toFixed(1)); // 5.5s → 3.4s check-line grace
  const seatsPerFlight = stage <= 3 ? 3 : stage <= 12 ? 4 : 5;
  const queueCapacity = stage <= 4 ? 6 : 7;

  const specialPool: PassengerKind[] = ['normal', 'crew', 'crew_flight'];
  if (stage >= 2) specialPool.push('vip');
  if (stage >= 3) specialPool.push('lost');

  const passFormats: PassFormat[] = ['color', 'city'];
  if (stage >= 4) passFormats.push('flight');
  if (stage >= 8) passFormats.push('flag');

  let twist: TerminalTwist = 'none';
  if (stage > 3) {
    if (s.region === 'middle-east') twist = 'rush_hour';
    else if (s.region === 'africa') twist = 'gate_change';
    else if (s.region === 'europe') twist = 'delays';
    else if (s.region === 'americas') twist = 'golden_hour';
    else if (s.region === 'asia-pacific') twist = 'night_shift';
  }

  const targetScore = Math.round(totalPassengers * (145 + t * 95));
  const targetChain = Math.min(12, 5 + Math.floor(stage / 6));

  return {
    stage,
    id: s.id,
    region: s.region,
    city: s.city,
    country: s.country,
    flag: s.flag,
    airportName: s.airportName,
    landmark: s.landmark,
    theme: s.theme,
    gates: makeGates(gateCount),
    destinations: buildDestinationPool(s.dests, s.city),
    totalPassengers,
    spawnInterval,
    walkSpeed,
    patience,
    seatsPerFlight,
    queueCapacity,
    passFormats,
    specialPool,
    introduces: INTRO_BY_STAGE[stage],
    twist,
    targetScore,
    targetChain,
    isBoss,
  };
});

export const ENDLESS_STAGE: AirportStage = {
  stage: 0,
  id: 'endless',
  region: 'middle-east',
  city: 'Global Hub',
  country: 'World',
  flag: '🌐',
  airportName: 'Endless International Concourse',
  landmark: 'burj',
  theme: SEEDS[0].theme,
  gates: makeGates(4),
  destinations: EXTRA_DESTINATIONS,
  totalPassengers: 9999,
  spawnInterval: 2.75,
  walkSpeed: 2.15,
  patience: 4.2,
  seatsPerFlight: 4,
  queueCapacity: 7,
  passFormats: ['color', 'city', 'flight', 'flag'],
  specialPool: ['normal', 'crew', 'vip', 'lost'],
  twist: 'golden_hour',
  targetScore: 3000,
  targetChain: 8,
  isEndless: true,
};

export const PASSENGER_DESCRIPTIONS: Record<
  Exclude<PassengerKind, 'normal'>,
  { title: string; badge: string; text: string; color: string; sprite: string }
> = {
  crew: {
    title: 'Terminal Staff',
    badge: 'STAFF',
    text: 'Airport staff passing through — drag/tap to clear faster, or let them walk by with zero penalty!',
    color: '#334155',
    sprite: resolveSpriteUrl('icons/w6'),
  },
  crew_flight: {
    title: 'Flight Crew',
    badge: '✈ CREW',
    text: 'Captains & attendants heading to their flight — click or swipe them to their assigned gate!',
    color: '#1d4ed8',
    sprite: resolveSpriteUrl('icons/w5'),
  },
  vip: {
    title: 'VIP Traveler',
    badge: '★ VIP 2×',
    text: 'Gold pass & impatient! Seat them quickly for 2× boarding points!',
    color: '#f59e0b',
    sprite: resolveSpriteUrl('icons/w4'),
  },
  sleepy: {
    title: 'Sleepy Flyer',
    badge: 'ZZZ',
    text: 'Dozes off in the queue! Tap them to wake up before directing to a gate.',
    color: '#6366f1',
    sprite: resolveSpriteUrl('icons/w3'),
  },
  lost: {
    title: 'Late Pass Flyer',
    badge: 'LATE PASS',
    text: 'Fumbles for their boarding pass and shows it late — tap to check early or react fast!',
    color: '#8a4df5',
    sprite: resolveSpriteUrl('icons/w7'),
  },
  family: {
    title: 'Family Group',
    badge: '2× SEATS',
    text: 'Travels together & fills 2 gate seats for +80 family bonus!',
    color: '#14b885',
    sprite: resolveSpriteUrl('icons/w8'),
  },
  security: {
    title: 'Suspicious Pass',
    badge: 'SECURITY',
    text: 'Invalid passport! Send to Passport Control (tap booth, swipe down, or Space).',
    color: '#ef2c56',
    sprite: resolveSpriteUrl('icons/w9'),
  },
  assist: {
    title: 'Priority Assist',
    badge: 'ASSIST +60',
    text: 'Extra patient traveler — escort smoothly to their gate for +60 bonus!',
    color: '#0ea5e9',
    sprite: resolveSpriteUrl('icons/w2'),
  },
  runner: {
    title: 'Last-Call Runner',
    badge: 'HURRY!',
    text: 'Running late with short patience! Route fast for +80 Express bonus!',
    color: '#ff7a29',
    sprite: resolveSpriteUrl('icons/w1'),
  },
};

export const TWIST_DESCRIPTIONS: Record<
  Exclude<TerminalTwist, 'none'>,
  { badge: string; title: string; text: string; color: string }
> = {
  rush_hour: {
    badge: 'RUSH HOUR',
    title: 'Terminal Rush Hour',
    text: 'Periodic arrival waves award +30 bonus points per boarded passenger!',
    color: '#f59e0b',
  },
  gate_change: {
    badge: 'GATE SWAP',
    title: 'Gate Changes',
    text: 'Flights occasionally swap gates mid-shift — watch the Departures Board!',
    color: '#8a4df5',
  },
  delays: {
    badge: 'DELAYS',
    title: 'Weather Delays',
    text: 'A gate may briefly pause for de-icing — route other flights while it clears!',
    color: '#0ea5e9',
  },
  golden_hour: {
    badge: '2× COINS',
    title: 'Golden Boarding',
    text: 'Golden Hour windows double every Airport Coin earned!',
    color: '#eab308',
  },
  night_shift: {
    badge: 'NIGHT SHIFT',
    title: 'Red-Eye Concourse',
    text: 'Glowing neon gate signs & +20% score multiplier all shift!',
    color: '#6366f1',
  },
};

const AIRLINE_PREFIXES = ['GR', 'NB', 'SK', 'EA', 'AF', 'TK', 'EK', 'JL', 'LH', 'QR'];

export function generateFlightCode(seedNum: number): string {
  const prefix = AIRLINE_PREFIXES[seedNum % AIRLINE_PREFIXES.length];
  const num = 104 + ((seedNum * 73) % 880);
  return `${prefix}${num}`;
}
