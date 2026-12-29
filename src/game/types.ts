export type ShapeKind = 'circle' | 'triangle' | 'star' | 'square' | 'diamond' | 'hex';

/** Passenger behaviour archetypes (each has unique interactions / animations). */
export type PassengerKind =
  | 'normal'
  | 'vip' // gold pass, impatient, 2× points if seated in time
  | 'family' // parent + child: walks slower, takes 2 seats
  | 'sleepy' // dozes off in the queue — tap to wake before routing
  | 'crew' // background transit airport staff: walks through harmlessly, optional click/drag to clear faster with zero penalty
  | 'crew_flight' // interactive flight crew (captain/attendant) assigned to a flight: click/drag to their boarding gate!
  | 'security' // suspicious passport — send to Passport Control
  | 'assist' // wheelchair: slow, generous patience, +assist bonus
  | 'runner' // last-call runner: very short patience, sprints
  | 'lost'; // pass hidden until you tap to check their passport

/** What information is printed on a passenger's boarding pass. */
export type PassFormat = 'color' | 'city' | 'flight' | 'flag';

export type RegionId = 'middle-east' | 'africa' | 'europe' | 'americas' | 'asia-pacific';

export type GameScreen = 'intro' | 'start' | 'board' | 'playing';

export type GameplayPhase = 'briefing' | 'countdown' | 'active' | 'paused' | 'won' | 'lost';

export type TerminalTwist =
  | 'none'
  | 'rush_hour' // arrival surges
  | 'gate_change' // flights swap gates mid-shift
  | 'delays' // a gate is temporarily delayed/closed
  | 'golden_hour' // 2× coins windows
  | 'night_shift'; // dim terminal, glowing signs

export type LandmarkKind =
  | 'azadi' | 'burj' | 'galata' | 'pearl' | 'kingdom' | 'petra' | 'pyramid' | 'hassan'
  | 'kilimanjaro' | 'tablemountain' | 'zuma' | 'obelisk' | 'eiffel' | 'bigben' | 'colosseum'
  | 'sagrada' | 'windmill' | 'hallgrim' | 'empire' | 'cntower' | 'chichen' | 'machupicchu'
  | 'sugarloaf' | 'obelisco' | 'marina' | 'watarun' | 'nseoul' | 'tokyotower' | 'opera' | 'skytower';

export interface RegionInfo {
  id: RegionId;
  label: string;
  terminal: string;
  startStage: number;
  endStage: number;
}

export interface AirportTheme {
  bgTop: string;
  bgBottom: string;
  ocean: string;
  oceanDeep: string;
  accent: string;
  floorA: string;
  floorB: string;
  towerTrim: string;
}

export interface Destination {
  id: string;
  city: string;
  flag: string;
}

export interface GateDef {
  id: string; // e.g. "A1"
  label: string;
  color: string;
  darkColor: string;
  textColor: string;
  shape: ShapeKind;
  side: 'left' | 'right';
  row: number;
}

export interface AirportStage {
  stage: number; // 1..30 (0 = endless)
  id: string;
  region: RegionId;
  city: string;
  country: string;
  flag: string;
  airportName: string;
  landmark: LandmarkKind;
  theme: AirportTheme;
  gates: GateDef[];
  /** Destination pool: first N are assigned to gates, the rest rotate in after departures. */
  destinations: Destination[];
  totalPassengers: number;
  spawnInterval: number;
  walkSpeed: number;
  patience: number; // seconds of patience for a normal passenger once queued
  seatsPerFlight: number;
  queueCapacity: number;
  passFormats: PassFormat[];
  specialPool: PassengerKind[];
  introduces?: Exclude<PassengerKind, 'normal'>;
  twist: TerminalTwist;
  targetScore: number;
  targetChain: number;
  isBoss?: boolean;
  isEndless?: boolean;
}

export interface Settings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  colorblindShapes: boolean;
  reduceMotion: boolean;
}

export interface StageRecord {
  stars: number; // 0..5
  bestScore: number;
  bestChain: number;
}

export interface SaveData {
  playerName: string;
  unlockedStage: number;
  coins: number;
  xp: number;
  endlessBestScore: number;
  totalBoarded: number;
  stages: Record<string, StageRecord>;
  settings: Settings;
}

export type GateStatus = 'boarding' | 'departing' | 'arriving' | 'delayed';

export interface ProjectedPassengerTag {
  id: number;
  x: number;
  y: number;
  scale: number;
  visible: boolean;
  selected: boolean;
  hovered: boolean;
  expanded: boolean;
  isFront: boolean;
  kind: PassengerKind;
  format: PassFormat;
  revealed: boolean;
  asleep: boolean;
  city: string;
  flag: string;
  flight: string;
  color: string;
  textColor: string;
  shape: ShapeKind;
  patience: number; // 0..1
  mood: 'happy' | 'meh' | 'angry';
  state: 'queue' | 'walking' | 'seated' | 'crew';
  bobPhase: number;
}

export interface ProjectedGateSign {
  gateId: string;
  label: string;
  x: number;
  y: number;
  side: 'left' | 'right';
  row: number;
  city: string;
  flag: string;
  flight: string;
  color: string;
  darkColor: string;
  textColor: string;
  shape: ShapeKind;
  seatsFilled: number;
  seatsTotal: number;
  status: GateStatus;
  statusTimer: number; // 0..1
  hotkey: string;
  pulseWrong: boolean;
  pulseRight: boolean;
  flipping: boolean;
  hovered: boolean;
}

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
}

export interface DepartureRow {
  flight: string;
  city: string;
  flag: string;
  gate: string;
  color: string;
  status: GateStatus;
}

export interface HudSnapshot {
  score: number;
  chain: number;
  bestChain: number;
  passesLeft: number;
  rippingPassIndex: number | null;
  boarded: number;
  processed: number;
  totalPassengers: number;
  progress: number;
  queueCount: number;
  queueCapacity: number;
  crowded: boolean;
  feverActive: boolean;
  finalRushActive: boolean;
  expressCharge: number; // 0..1
  expressActive: boolean;
  expressLeft: number; // 0..1
  twistActive: TerminalTwist;
  isEndless: boolean;
  isBoss: boolean;
  coinsEarnedSoFar: number;
  securityPending: boolean;
  selectedId: number | null;
  bannerText: string | null;
  bannerTone?: 'normal' | 'fever' | 'rush' | 'express' | 'golden' | 'boss' | 'gate';
  tags: ProjectedPassengerTag[];
  gateSigns: ProjectedGateSign[];
  departures: DepartureRow[];
  securityAnchor: { x: number; y: number } | null;
  popups: FloatingPopup[];
}

export interface StarBreakdown {
  passesStars: number;
  scoreStar: boolean;
  chainStar: boolean;
}

export interface RunTelemetry {
  boarded: number;
  flightsDeparted: number;
  vipSeated: number;
  securityCaught: number;
  maxChain: number;
  feverTriggered: boolean;
}

export interface StageResult {
  won: boolean;
  score: number;
  targetScore: number;
  targetChain: number;
  correct: number;
  total: number;
  bestChain: number;
  passesLeft: number;
  stars: number;
  breakdown: StarBreakdown;
  coinsEarned: number;
  newRecord: boolean;
  newUnlock: boolean;
  isEndless?: boolean;
  isBoss?: boolean;
  xpEarned: number;
  telemetry: RunTelemetry;
  reason?: string;
}
