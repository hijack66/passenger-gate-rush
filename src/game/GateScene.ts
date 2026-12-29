import * as THREE from 'three';
import { audio } from './audio';
import { buildLandmark } from './landmarks';
import {
  buildAirplaneProp,
  buildAirportProp,
  buildPassengerStandee,
  type PassengerVisualHandle,
} from './passengerBuilder';
import { pickPassengerSprite } from './passengerCatalog';
import { AIRPORTS, generateFlightCode } from './stages';
import type {
  AirportStage,
  DepartureRow,
  Destination,
  FloatingPopup,
  GameplayPhase,
  GateDef,
  GateStatus,
  HudSnapshot,
  PassengerKind,
  PassFormat,
  ProjectedGateSign,
  ProjectedPassengerTag,
  RunTelemetry,
  StageResult,
} from './types';

interface GateRuntime {
  def: GateDef;
  z: number;
  xDir: -1 | 1;
  dest: Destination;
  flight: string;
  seatsFilled: number;
  seatsTotal: number;
  status: GateStatus;
  statusTimer: number;
  statusMax: number;
  hitMesh: THREE.Mesh;
  archMat: THREE.MeshToonMaterial;
  scannerMat: THREE.MeshBasicMaterial;
  floorStickerMat: THREE.MeshBasicMaterial;
  jetBridgeGroup: THREE.Group;
  jetBridgeBaseX: number;
  doorL: THREE.Mesh;
  doorR: THREE.Mesh;
  doorOpen: number;
  signAnchor: THREE.Vector3;
  planeGroup: THREE.Group;
  planeBaseX: number;
  planeBaseZ: number;
  pulseRight: number;
  pulseWrong: number;
  flipTimer: number;
}

interface ActivePassenger {
  id: number;
  kind: PassengerKind;
  format: PassFormat;
  targetGateId: string; // '__crew__' | GateDef.id
  city: string;
  flag: string;
  flight: string;
  color: string;
  textColor: string;
  shape: GateDef['shape'];
  revealed: boolean;
  asleep: boolean;
  seatsNeeded: number;
  visual: PassengerVisualHandle;
  speedMult: number;
  x: number;
  y: number;
  z: number;
  slotIndex: number;
  state:
    | 'entering'
    | 'queue'
    | 'walking'
    | 'scanning'
    | 'to_seat'
    | 'seated'
    | 'boarding'
    | 'security_walk'
    | 'crew'
    | 'crew_clear'
    | 'leaving';
  targetGate?: GateRuntime;
  seatIndex: number;
  walkT: number;
  scanTimer: number;
  waypoints: Array<{ x: number; z: number }>;
  walkStartX: number;
  walkStartZ: number;
  walkEndX: number;
  walkEndZ: number;
  patience: number;
  patienceMax: number;
  bobPhase: number;
  wrongGate?: boolean;
  jitterX: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface GateSceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStageComplete: (result: StageResult) => void;
}

const CARTOON_INK = '#1b1f3e';

let sharedInkEdgeMat: THREE.LineBasicMaterial | null = null;
let sharedInkBackMat: THREE.MeshBasicMaterial | null = null;
let sharedToonGradient: THREE.DataTexture | null = null;

function getToonGradient(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;
  const data = new Uint8Array([
    144, 146, 162, 255,
    192, 196, 212, 255,
    232, 235, 244, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonGradient = tex;
  return tex;
}

function addInkOutline(mesh: THREE.Mesh, threshold = 28, backHullScale = 1.07): void {
  if (!sharedInkEdgeMat) {
    sharedInkEdgeMat = new THREE.LineBasicMaterial({
      color: CARTOON_INK,
      transparent: true,
      opacity: 0.92,
    });
  }
  if (!sharedInkBackMat) {
    sharedInkBackMat = new THREE.MeshBasicMaterial({
      color: CARTOON_INK,
      side: THREE.BackSide,
    });
  }
  const type = mesh.geometry.type;
  if (type === 'CylinderGeometry' || type === 'SphereGeometry' || type === 'ConeGeometry') {
    const hull = new THREE.Mesh(mesh.geometry, sharedInkBackMat);
    hull.scale.set(
      backHullScale,
      type === 'CylinderGeometry' ? 1.006 : backHullScale,
      backHullScale,
    );
    hull.castShadow = false;
    hull.receiveShadow = false;
    mesh.add(hull);
  } else {
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
    const lines = new THREE.LineSegments(edges, sharedInkEdgeMat);
    lines.renderOrder = 2;
    mesh.add(lines);
  }
}

function createFloorTileTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);
  ctx.fillStyle = colorB;
  ctx.fillRect(256, 0, 256, 256);
  ctx.fillRect(0, 256, 256, 256);

  const tiles = [[0, 0], [256, 0], [0, 256], [256, 256]];
  for (const [tx, ty] of tiles) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(tx + 10, ty + 10, 236, 236, 18);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(27,31,62,0.06)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(tx + 2, ty + 2, 252, 252, 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 11);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConcourseFloorDecalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 1024);

  // Clean sunlit airport promenade overlay (flush on floor, zero conveyor look!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.roundRect(24, 16, 464, 992, 34);
  ctx.fill();

  // Crisp airport sky-blue guide borders
  ctx.strokeStyle = '#2b82f6';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(36, 28, 440, 968, 26);
  ctx.stroke();

  // Top "DEPARTURES" painted floor sticker
  ctx.fillStyle = '#1b1f3e';
  ctx.beginPath();
  ctx.roundRect(108, 64, 296, 56, 16);
  ctx.fill();
  ctx.fillStyle = '#ffcf2e';
  ctx.font = '800 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✈ DEPARTURES', 256, 93);

  // Painted walking footprints & soft guide arrows down the promenade
  for (let y = 185; y <= 760; y += 110) {
    ctx.fillStyle = 'rgba(43, 130, 246, 0.24)';
    // Left & right stylized shoe prints
    ctx.beginPath();
    ctx.ellipse(234, y, 12, 22, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(278, y + 36, 12, 22, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front "WAIT HERE" boarding check-line floor decal
  ctx.fillStyle = 'rgba(255, 191, 33, 0.28)';
  ctx.beginPath();
  ctx.roundRect(74, 838, 364, 118, 20);
  ctx.fill();
  ctx.setLineDash([18, 12]);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(74, 838, 364, 118, 20);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#1b1f3e';
  ctx.font = '800 28px sans-serif';
  ctx.fillText('BOARDING CHECK LINE', 256, 898);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGateFloorStickerTexture(
  label: string,
  city: string,
  flag: string,
  color: string,
  side: 'left' | 'right',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  // Soft translucent painted boarding lane on the terrazzo floor
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.roundRect(10, 20, 492, 216, 28);
  ctx.fill();

  // Bold gate-colored floor border
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(18, 28, 476, 200, 22);
  ctx.stroke();

  const arrowX = side === 'left' ? 76 : 436;
  const pillX = side === 'left' ? 286 : 226;

  // Directional floor arrow pointing into the boarding counter
  ctx.fillStyle = color;
  ctx.beginPath();
  if (side === 'left') {
    ctx.moveTo(arrowX - 42, 128);
    ctx.lineTo(arrowX + 12, 78);
    ctx.lineTo(arrowX + 12, 108);
    ctx.lineTo(arrowX + 46, 108);
    ctx.lineTo(arrowX + 46, 148);
    ctx.lineTo(arrowX + 12, 148);
    ctx.lineTo(arrowX + 12, 178);
  } else {
    ctx.moveTo(arrowX + 42, 128);
    ctx.lineTo(arrowX - 12, 78);
    ctx.lineTo(arrowX - 12, 108);
    ctx.lineTo(arrowX - 46, 108);
    ctx.lineTo(arrowX - 46, 148);
    ctx.lineTo(arrowX - 12, 148);
    ctx.lineTo(arrowX - 12, 178);
  }
  ctx.closePath();
  ctx.fill();

  // Dark navy badge showing Gate Code + City + Flag ("A1 · DOHA")
  ctx.fillStyle = '#1b1f3e';
  ctx.beginPath();
  ctx.roundRect(pillX - 156, 60, 312, 136, 22);
  ctx.fill();

  // Top sub-label: "GATE A1" in gold
  ctx.fillStyle = '#ffcf2e';
  ctx.font = '800 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`GATE ${label}`, pillX, 94);

  // Main bold city name + flag
  ctx.fillStyle = '#ffffff';
  const cityText = `${flag} ${city.toUpperCase()}`;
  const fontSize = city.length > 9 ? 32 : 38;
  ctx.font = `800 ${fontSize}px sans-serif`;
  ctx.fillText(cityText, pillX, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrushedSteelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#f4f8fd');
  grad.addColorStop(0.14, '#dfe8f3');
  grad.addColorStop(0.32, '#b9c8db');
  grad.addColorStop(0.48, '#edf3fa');
  grad.addColorStop(0.62, '#cad7e6');
  grad.addColorStop(0.84, '#92a4bb');
  grad.addColorStop(1.0, '#bccadb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let y = 6; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(56,74,104,0.065)';
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffffff';
  for (const sx of [40, 210, 390]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 42, 0);
    ctx.lineTo(sx - 18, 256);
    ctx.lineTo(sx - 56, 256);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(0, 14, 512, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.5, 1);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export class GateScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: GateSceneCallbacks;

  private worldRoot = new THREE.Group();
  private gatesGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private passengersGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private floorMat!: THREE.MeshToonMaterial;
  private walkwayTex!: THREE.CanvasTexture;
  private steelTex!: THREE.CanvasTexture;
  private railGoldMat!: THREE.MeshStandardMaterial;
  private roofFan!: THREE.Group;
  private doorLeft!: THREE.Mesh;
  private doorRight!: THREE.Mesh;
  private doorOpen = 0;
  private landmarkObj: THREE.Object3D | null = null;
  private activeRing!: THREE.Mesh;
  private securityHitMesh!: THREE.Mesh;
  private planeShadow!: THREE.Mesh;
  private planeShadowT = -2;

  private gates: GateRuntime[] = [];
  private passengers: ActivePassenger[] = [];
  private particles: Particle[] = [];
  private popups: Array<FloatingPopup & { life: number }> = [];
  private nextPassengerId = 1;
  private nextPopupId = 1;
  private flightCounter = 1;
  private destCursor = 0;

  private phase: GameplayPhase = 'briefing';
  private stage: AirportStage = AIRPORTS[0];
  private reduceMotion = false;
  private isPortrait = false;
  private concourseDecal!: THREE.Mesh;
  private entryGroup!: THREE.Group;
  private stanchionsGroup = new THREE.Group();

  // Simulation state
  private score = 0;
  private chain = 0;
  private bestChain = 0;
  private passesLeft = 3;
  private rippingPassIndex: number | null = null;
  private ripClearTimer = 0;
  private spawnedCount = 0;
  private processedCount = 0;
  private boardedCount = 0;
  private flightsDeparted = 0;
  private vipSeated = 0;
  private securityCaught = 0;
  private feverActive = false;
  private feverTriggered = false;
  private finalRushActive = false;
  private coinsEarned = 0;
  private spawnTimer = 0;
  private countdownTimer = 0;
  private overflowTimer = 0;
  private bannerText: string | null = null;
  private bannerTone: HudSnapshot['bannerTone'] = 'normal';
  private bannerClearTimer = 0;
  private shakeTime = 0;
  private shakeMag = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private lastGateId = '';
  private introSpawned = false;
  private lastWasStaff = false;

  // Express Lane power-up (golden calm + sprint)
  private expressPoints = 0;
  private readonly expressTarget = 6;
  private expressTimer = 0;
  private readonly expressDuration = 5.0;
  private hitstopTimer = 0;

  // Twist timers
  private twistCycleTimer = 11.0;
  private twistActiveTimer = 0;
  private endlessMilestone = 12;

  // Selection, hover & pointer dragging
  private selectedId: number | null = null;
  private hoveredPassengerId: number | null = null;
  private draggingPassenger: ActivePassenger | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private hoveredGateId: string | null = null;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  private baseCamPos = new THREE.Vector3(0, 12.2, 9.0);
  private baseCamLook = new THREE.Vector3(0, 0, 0.8);
  private rafId: number | null = null;
  private lastTime = 0;
  private resizeObserver: ResizeObserver;
  private keyHandler: (e: KeyboardEvent) => void;

  private readonly entryZ = -5.05;
  private readonly securityZ = 6.15;

  constructor(container: HTMLElement, callbacks: GateSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#24cfa6');
    this.scene.fog = new THREE.Fog('#24cfa6', 26, 48);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight('#ffffff', '#198b78', 0.96);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fffbe8', 1.32);
    sun.position.set(7, 15, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    const d = 12;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);

    this.scene.add(this.worldRoot);
    this.worldRoot.add(this.gatesGroup);
    this.worldRoot.add(this.propsGroup);
    this.worldRoot.add(this.passengersGroup);
    this.worldRoot.add(this.fxGroup);

    this.buildStaticTerminal();
    this.configureStage(AIRPORTS[0]);

    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.keyHandler = (e: KeyboardEvent) => this.onKeyDown(e);
    window.addEventListener('keydown', this.keyHandler);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private buildStaticTerminal(): void {
    // Glossy illustrated terminal terrazzo floor
    const floorTex = createFloorTileTexture(this.stage.theme.floorA, this.stage.theme.floorB);
    this.floorMat = new THREE.MeshToonMaterial({
      map: floorTex,
      gradientMap: getToonGradient(),
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.worldRoot.add(floor);

    // Open sunlit airport concourse promenade painted flush on the floor (ZERO conveyor belt!)
    this.walkwayTex = createConcourseFloorDecalTexture();
    this.concourseDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 9.8),
      new THREE.MeshBasicMaterial({
        map: this.walkwayTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.concourseDecal.rotation.x = -Math.PI / 2;
    this.concourseDecal.position.set(0, 0.015, 0.95);
    this.worldRoot.add(this.concourseDecal);

    // Brushed steel & velvet-rope airport queue stanchions flanking the entry & front check area
    this.steelTex = createBrushedSteelTexture();
    const steelWallMat = new THREE.MeshStandardMaterial({
      color: '#eaf1f8',
      map: this.steelTex,
      roughness: 0.34,
      metalness: 0.32,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: '#1e3a8a',
      roughness: 0.45,
      metalness: 0.15,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    const stanchionMat = new THREE.MeshToonMaterial({
      color: '#cbd5e1',
      gradientMap: getToonGradient(),
    });
    this.railGoldMat = ropeMat;

    this.worldRoot.add(this.stanchionsGroup);
    [-1.75, 1.75].forEach((rx) => {
      const postZs = [-3.3, -2.0, 4.4, 5.5];
      postZs.forEach((pz) => {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 12), stanchionMat);
        base.position.set(rx, 0.03, pz);
        addInkOutline(base, 28, 1.15);
        this.stanchionsGroup.add(base);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 10), steelWallMat);
        pole.position.set(rx, 0.39, pz);
        pole.castShadow = true;
        addInkOutline(pole, 28, 1.2);
        this.stanchionsGroup.add(pole);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), stanchionMat);
        cap.position.set(rx, 0.78, pz);
        addInkOutline(cap, 28, 1.22);
        this.stanchionsGroup.add(cap);
      });

      [[-3.3, -2.0], [4.4, 5.5]].forEach(([zA, zB]) => {
        const midZ = (zA + zB) / 2;
        const len = Math.abs(zB - zA);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 10), ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.set(rx, 0.62, midZ);
        addInkOutline(rope, 28, 1.25);
        this.stanchionsGroup.add(rope);
      });
    });

    // Sleek Airport Automatic Glass Sliding Door Entrance (replaces the old emitter box!)
    const entry = new THREE.Group();
    this.entryGroup = entry;
    entry.position.set(0, 0, -4.65);

    // Clear airport glass facade flanking the automatic sliding doors
    const facadeGlassMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.18,
    });
    const slidingGlassMat = new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      transparent: true,
      opacity: 0.56,
      roughness: 0.08,
      metalness: 0.22,
    });

    // Left & right stationary glass sidelights with brushed-steel mullions
    [-1.78, 1.78].forEach((sx) => {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.22, 0.08), facadeGlassMat);
      sideGlass.position.set(sx, 1.12, 0);
      addInkOutline(sideGlass);
      entry.add(sideGlass);
    });

    // Vertical brushed-steel architectural frame columns
    [-2.26, -1.3, 1.3, 2.26].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 0.22), steelWallMat);
      col.position.set(px, 1.24, 0);
      col.castShadow = true;
      addInkOutline(col);
      entry.add(col);
    });

    // Sleek overhead brushed-steel & airport-blue transom canopy with sensor bar
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.34, 0.38), steelWallMat);
    headerBeam.position.set(0, 2.42, 0);
    headerBeam.castShadow = true;
    addInkOutline(headerBeam);
    entry.add(headerBeam);

    const blueTrim = new THREE.Mesh(
      new THREE.BoxGeometry(4.76, 0.14, 0.42),
      new THREE.MeshToonMaterial({ color: '#2b82f6', gradientMap: getToonGradient() }),
    );
    blueTrim.position.set(0, 2.64, 0);
    addInkOutline(blueTrim);
    entry.add(blueTrim);

    // Motion sensor bar centered above the glass sliding doors
    const sensorBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.1, 0.14),
      new THREE.MeshBasicMaterial({ color: '#1b1f3e' }),
    );
    sensorBar.position.set(0, 2.28, 0.2);
    entry.add(sensorBar);

    const sensorLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.05, 0.04),
      new THREE.MeshBasicMaterial({ color: '#22c55e' }),
    );
    sensorLed.position.set(0, 2.28, 0.28);
    entry.add(sensorLed);

    // Two wide automatic glass sliding door panels with chrome vertical handles!
    this.doorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.2, 0.06), slidingGlassMat);
    this.doorLeft.position.set(-0.62, 1.11, 0.06);
    addInkOutline(this.doorLeft);
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.1), steelWallMat);
    handleL.position.set(0.5, 0, 0.04);
    this.doorLeft.add(handleL);
    entry.add(this.doorLeft);

    this.doorRight = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.2, 0.06), slidingGlassMat);
    this.doorRight.position.set(0.62, 1.11, 0.06);
    addInkOutline(this.doorRight);
    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.1), steelWallMat);
    handleR.position.set(-0.5, 0, 0.04);
    this.doorRight.add(handleR);
    entry.add(this.doorRight);

    // Dummy group so legacy roofFan reference stays harmless
    this.roofFan = new THREE.Group();
    this.worldRoot.add(entry);

    // Dummy invisible mesh for legacy pointer handler
    this.securityHitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.securityHitMesh.position.set(0, -10, 0);
    this.worldRoot.add(this.securityHitMesh);

    // Active selection ring under the selected passenger
    this.activeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.06, 36),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      }),
    );
    this.activeRing.rotation.x = -Math.PI / 2;
    this.activeRing.position.y = 0.06;
    this.activeRing.visible = false;
    this.worldRoot.add(this.activeRing);

    // Soft airplane shadow sweeping diagonally across the terminal
    const sc = document.createElement('canvas');
    sc.width = 256;
    sc.height = 256;
    const sctx = sc.getContext('2d')!;
    sctx.fillStyle = 'rgba(10, 28, 35, 0.14)';
    sctx.beginPath();
    sctx.ellipse(128, 128, 16, 78, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.beginPath();
    sctx.moveTo(128, 92);
    sctx.lineTo(28, 152);
    sctx.lineTo(128, 134);
    sctx.lineTo(228, 152);
    sctx.closePath();
    sctx.fill();
    sctx.beginPath();
    sctx.moveTo(128, 178);
    sctx.lineTo(90, 206);
    sctx.lineTo(166, 206);
    sctx.closePath();
    sctx.fill();
    const shadowTex = new THREE.CanvasTexture(sc);
    this.planeShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 6.4),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    this.planeShadow.rotation.x = -Math.PI / 2;
    this.planeShadow.rotation.z = -0.6;
    this.planeShadow.position.set(16, 0.08, -10);
    this.worldRoot.add(this.planeShadow);
  }

  public setSettings(reduceMotion: boolean): void {
    this.reduceMotion = reduceMotion;
  }

  public configureStage(stage: AirportStage): void {
    this.stage = stage;
    this.clearPassengers();
    this.popups = [];
    this.flightCounter = 1 + stage.stage * 7;
    this.destCursor = 0;

    // Theme sky & floor (night_shift dims the sky into deep twilight!)
    const isNight = stage.twist === 'night_shift';
    const bgCol = isNight ? '#1b264f' : stage.theme.bgTop;
    this.scene.background = new THREE.Color(bgCol);
    this.scene.fog = new THREE.Fog(bgCol, 26, 48);
    this.floorMat.map?.dispose();
    this.floorMat.map = createFloorTileTexture(
      isNight ? '#2c3d73' : stage.theme.floorA,
      isNight ? '#243261' : stage.theme.floorB,
    );
    this.floorMat.needsUpdate = true;

    // Iconic 3D city landmark on top-right terrace
    if (this.landmarkObj) {
      this.worldRoot.remove(this.landmarkObj);
      this.landmarkObj = null;
    }
    this.landmarkObj = buildLandmark(stage.landmark, stage.theme.towerTrim);
    this.landmarkObj.position.set(3.45, 0, -4.45);
    this.landmarkObj.scale.setScalar(0.84);
    this.worldRoot.add(this.landmarkObj);

    this.rebuildGates(stage);
    this.rebuildAirportProps(stage);

    // Reset simulation counters
    this.phase = 'briefing';
    this.score = 0;
    this.chain = 0;
    this.bestChain = 0;
    this.passesLeft = 3;
    this.rippingPassIndex = null;
    this.ripClearTimer = 0;
    this.spawnedCount = 0;
    this.processedCount = 0;
    this.boardedCount = 0;
    this.flightsDeparted = 0;
    this.vipSeated = 0;
    this.securityCaught = 0;
    this.feverActive = false;
    this.feverTriggered = false;
    this.finalRushActive = false;
    this.coinsEarned = 0;
    this.spawnTimer = 0.5;
    this.overflowTimer = 0;
    this.expressPoints = 0;
    this.expressTimer = 0;
    this.hitstopTimer = 0;
    this.twistCycleTimer = 11.0;
    this.twistActiveTimer = 0;
    this.endlessMilestone = 12;
    this.selectedId = null;
    this.bannerText = null;
    this.bannerClearTimer = 0;
    this.lastGateId = '';
    this.introSpawned = false;
    this.lastWasStaff = false;

    this.emitHud();
  }

  private nextDestination(excludeIds: Set<string>): Destination {
    const pool = this.stage.destinations;
    for (let i = 0; i < pool.length; i++) {
      const cand = pool[(this.destCursor + i) % pool.length];
      if (!excludeIds.has(cand.id)) {
        this.destCursor = (this.destCursor + i + 1) % pool.length;
        return cand;
      }
    }
    const fallback = pool[this.destCursor % pool.length];
    this.destCursor++;
    return fallback;
  }

  private rebuildGates(stage: AirportStage): void {
    while (this.gatesGroup.children.length > 0) {
      this.gatesGroup.remove(this.gatesGroup.children[0]);
    }
    this.gates = [];

    const pMode = this.isPortrait;
    this.concourseDecal.scale.set(pMode ? 0.72 : 1.0, 1.0, 1.0);
    this.stanchionsGroup.scale.set(pMode ? 0.74 : 1.0, 1.0, 1.0);
    this.entryGroup.position.set(0, 0, pMode ? -4.75 : -4.65);
    this.entryGroup.scale.setScalar(pMode ? 0.82 : 1.0);
    if (this.landmarkObj) {
      this.landmarkObj.position.set(pMode ? 1.85 : 3.65, 0, pMode ? -6.55 : -4.85);
      this.landmarkObj.scale.setScalar(pMode ? 0.56 : 0.82);
    }

    const defs = stage.gates;
    const rowCount = Math.ceil(defs.length / 2);
    const zRows = pMode
      ? rowCount === 1
        ? [0.65]
        : rowCount === 2
          ? [-1.65, 2.35]
          : [-2.85, 0.55, 3.85]
      : rowCount === 1
        ? [1.1]
        : rowCount === 2
          ? [-1.25, 2.75]
          : [-2.45, 0.85, 4.15];

    const gateX = pMode ? 2.55 : 4.95;
    const stickerX = pMode ? 1.65 : 3.25;
    const stickerW = pMode ? 1.9 : 3.55;
    const stickerH = pMode ? 1.42 : 1.92;
    const signX = pMode ? 2.5 : 5.25;
    const signY = pMode ? 2.9 : 3.15;
    const planeX = pMode ? 5.15 : 9.15;

    const usedDest = new Set<string>();
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#eef4fb',
      map: this.steelTex,
      roughness: 0.3,
      metalness: 0.32,
    });
    const bridgeBodyMat = new THREE.MeshToonMaterial({
      color: '#f1f5f9',
      gradientMap: getToonGradient(),
    });
    const bridgeWindowMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.14,
      metalness: 0.25,
    });
    const rubberMat = new THREE.MeshToonMaterial({
      color: '#1e293b',
      gradientMap: getToonGradient(),
    });

    defs.forEach((def) => {
      const xDir: -1 | 1 = def.side === 'left' ? -1 : 1;
      const z = zRows[Math.min(def.row, zRows.length - 1)];
      const dest = this.nextDestination(usedDest);
      usedDest.add(dest.id);
      const flight = generateFlightCode(this.flightCounter++);

      // Painted airport floor sticker & guide lane showing Gate Code + City + Flag
      const floorStickerTex = createGateFloorStickerTexture(
        def.label,
        dest.city,
        dest.flag,
        def.color,
        def.side,
      );
      const floorStickerMat = new THREE.MeshBasicMaterial({
        map: floorStickerTex,
        transparent: true,
        depthWrite: false,
      });
      const floorSticker = new THREE.Mesh(
        new THREE.PlaneGeometry(stickerW, stickerH),
        floorStickerMat,
      );
      floorSticker.rotation.x = -Math.PI / 2;
      floorSticker.position.set(xDir * stickerX, 0.016, z);
      this.gatesGroup.add(floorSticker);

      // Realistic Airport Boarding Gate: e-Gate Scanner Podium + Automatic Glass Boarding Doors + 3D Jet Bridge!
      const archMat = new THREE.MeshToonMaterial({
        color: def.color,
        gradientMap: getToonGradient(),
      });
      const gateGroup = new THREE.Group();
      gateGroup.position.set(xDir * gateX, 0, z);
      if (pMode) gateGroup.scale.setScalar(0.84);

      // Automated Boarding-Pass e-Gate Podium (no character sitting behind it!)
      const podium = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.94, 0.52), steelMat);
      podium.position.set(-xDir * 0.42, 0.47, 0.92);
      podium.castShadow = true;
      podium.receiveShadow = true;
      addInkOutline(podium);
      gateGroup.add(podium);

      const podiumStripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.54), archMat);
      podiumStripe.position.set(-xDir * 0.42, 0.72, 0.92);
      addInkOutline(podiumStripe);
      gateGroup.add(podiumStripe);

      const scannerMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
      const scannerPad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.32), scannerMat);
      scannerPad.position.set(-xDir * 0.42, 0.98, 0.92);
      addInkOutline(scannerPad);
      gateGroup.add(scannerPad);

      // Automatic Sliding Glass Boarding Door Portal
      const glassDoorFrame = new THREE.Group();
      glassDoorFrame.position.set(0, 0, 0);

      [-0.96, 0.96].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 0.22), steelMat);
        post.position.set(0, 1.05, pz);
        post.castShadow = true;
        addInkOutline(post);
        glassDoorFrame.add(post);
      });
      const transom = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 2.24), archMat);
      transom.position.set(0, 2.15, 0);
      transom.castShadow = true;
      addInkOutline(transom);
      glassDoorFrame.add(transom);

      const boardGlassMat = new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.5,
        roughness: 0.08,
        metalness: 0.22,
      });
      const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.92, 0.88), boardGlassMat);
      doorL.position.set(0, 0.96, -0.45);
      addInkOutline(doorL);
      glassDoorFrame.add(doorL);

      const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.92, 0.88), boardGlassMat);
      doorR.position.set(0, 0.96, 0.45);
      addInkOutline(doorR);
      glassDoorFrame.add(doorR);
      gateGroup.add(glassDoorFrame);

      // Direct 3D Enclosed Jet Bridge (Passenger Boarding Bridge) connecting the gate straight to the airplane!
      const jetBridgeGroup = new THREE.Group();
      const jetBridgeBaseX = xDir * 1.55;
      jetBridgeGroup.position.set(jetBridgeBaseX, 0, 0);

      // Main enclosed white-and-steel jet bridge corridor
      const tunnelLen = 2.7;
      const tunnelBody = new THREE.Mesh(
        new THREE.BoxGeometry(tunnelLen, 1.62, 1.48),
        bridgeBodyMat,
      );
      tunnelBody.position.set(0, 1.15, 0);
      tunnelBody.castShadow = true;
      tunnelBody.receiveShadow = true;
      addInkOutline(tunnelBody);
      jetBridgeGroup.add(tunnelBody);

      // Gate-colored top accent stripe along the jet bridge
      const bridgeStripe = new THREE.Mesh(
        new THREE.BoxGeometry(tunnelLen + 0.04, 0.2, 1.52),
        archMat,
      );
      bridgeStripe.position.set(0, 1.82, 0);
      addInkOutline(bridgeStripe);
      jetBridgeGroup.add(bridgeStripe);

      // Panoramic blue tinted jet bridge windows facing the viewer
      [-0.75, 0, 0.75].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.06), bridgeWindowMat);
        win.position.set(wx, 1.24, 0.74);
        addInkOutline(win);
        jetBridgeGroup.add(win);
      });

      // Flexible dark rubber accordion docking canopy touching the aircraft door
      const dockHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.56, 1.58), rubberMat);
      dockHood.position.set(xDir * (tunnelLen / 2 + 0.14), 1.14, 0);
      addInkOutline(dockHood);
      jetBridgeGroup.add(dockHood);

      // Steel support legs & wheeled bogie underneath the jet bridge
      const supportCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.66, 10), steelMat);
      supportCol.position.set(xDir * 0.45, 0.33, 0);
      addInkOutline(supportCol, 28, 1.18);
      jetBridgeGroup.add(supportCol);

      [-0.42, 0.42].forEach((wz) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), rubberMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(xDir * 0.45, 0.2, wz);
        addInkOutline(wheel, 28, 1.18);
        jetBridgeGroup.add(wheel);
      });

      gateGroup.add(jetBridgeGroup);
      this.gatesGroup.add(gateGroup);

      // Parked cartoon airliner docked directly onto the jet bridge hood!
      const planeGroup = buildAirplaneProp(pMode ? 2.55 : 3.25);
      const planeBaseX = xDir * planeX;
      const planeBaseZ = z - 0.1;
      planeGroup.position.set(planeBaseX, 0.04, planeBaseZ);
      if (xDir < 0) planeGroup.scale.x = -1;
      this.gatesGroup.add(planeGroup);

      // Clickable hit pad covering the floor sticker & boarding gate
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(pMode ? 3.2 : 4.8, 1.8, 2.3),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.position.set(xDir * (pMode ? 2.35 : 3.9), 0.85, z);
      hitMesh.userData.gateId = def.id;
      this.gatesGroup.add(hitMesh);

      this.gates.push({
        def,
        z,
        xDir,
        dest,
        flight,
        seatsFilled: 0,
        seatsTotal: stage.seatsPerFlight,
        status: 'boarding',
        statusTimer: 0,
        statusMax: 1,
        hitMesh,
        archMat,
        scannerMat,
        floorStickerMat,
        jetBridgeGroup,
        jetBridgeBaseX,
        doorL,
        doorR,
        doorOpen: 0,
        signAnchor: new THREE.Vector3(xDir * signX, signY, z),
        planeGroup,
        planeBaseX,
        planeBaseZ,
        pulseRight: 0,
        pulseWrong: 0,
        flipTimer: 0,
      });
    });
  }

  private rebuildAirportProps(_stage: AirportStage): void {
    while (this.propsGroup.children.length > 0) {
      this.propsGroup.remove(this.propsGroup.children[0]);
    }
    const pMode = this.isPortrait;

    // Clean, polished airport environment: keep the 6 crisp shops & Departures board, ZERO chairs/clutter!
    const placements: Array<{ id: string; x: number; z: number; size: number }> = pMode
      ? [
          // Top terminal wall flanking the glass entrance (zero overlap with entrance)
          { id: 'shop_cafe', x: -2.95, z: -5.85, size: 1.85 },
          { id: 'shop_dutyfree', x: 3.05, z: -5.85, size: 1.85 },
          // Clean bottom retail row (zero chairs, zero overlap with Express or Gate Bar)
          { id: 'shop_gift', x: -2.85, z: 5.95, size: 1.7 },
          { id: 'shop_info', x: -1.15, z: 6.1, size: 1.2 },
          { id: 'shop_vending', x: 0.95, z: 6.1, size: 1.05 },
          { id: 'shop_news', x: 2.85, z: 5.95, size: 1.7 },
        ]
      : [
          // Clean, balanced desktop / landscape terminal perimeter (all 6 shops, zero chairs, zero clutter)
          { id: 'shop_cafe', x: -6.8, z: -4.7, size: 2.45 },
          { id: 'prop_8', x: -3.6, z: -4.8, size: 2.15 },
          { id: 'prop_10', x: -2.35, z: -4.75, size: 1.15 },
          { id: 'prop_10', x: 2.35, z: -4.75, size: 1.15 },
          { id: 'shop_vending', x: 4.95, z: -4.7, size: 1.35 },
          { id: 'shop_dutyfree', x: 6.8, z: -4.7, size: 2.45 },
          { id: 'shop_gift', x: -6.8, z: 5.5, size: 2.35 },
          { id: 'shop_info', x: -3.5, z: 5.65, size: 1.65 },
          { id: 'shop_news', x: 6.8, z: 5.5, size: 2.35 },
        ];

    for (const p of placements) {
      const obj = buildAirportProp(p.id, p.size);
      obj.position.set(p.x, 0.01, p.z);
      this.propsGroup.add(obj);
    }
  }

  public startStage(): void {
    this.phase = 'countdown';
    this.countdownTimer = 0.95;
    this.bannerText = this.stage.isBoss
      ? 'BOSS SHIFT! +100🪙'
      : this.stage.isEndless
        ? 'ENDLESS CONCOURSE!'
        : 'All aboard — gates open!';
    this.bannerTone = this.stage.isBoss ? 'boss' : this.stage.isEndless ? 'rush' : 'normal';
    audio.setMusicMode('gameplay');
    audio.setBeltRunning(false);
    audio.playAirportChime(0, 0.3);
    this.emitHud();
  }

  public pause(): void {
    if (this.phase === 'active' || this.phase === 'countdown') {
      this.phase = 'paused';
      audio.setMusicMode('ambient');
      this.emitHud();
    }
  }

  public resume(): void {
    if (this.phase === 'paused') {
      this.phase = 'active';
      audio.setMusicMode('gameplay');
      this.emitHud();
    }
  }

  public restartStage(): void {
    this.configureStage(this.stage);
    this.startStage();
  }

  public activateExpressLane(): void {
    if (
      this.phase !== 'active' ||
      this.expressPoints < this.expressTarget ||
      this.expressTimer > 0
    ) {
      return;
    }
    this.expressPoints = 0;
    this.expressTimer = this.expressDuration;
    if (!this.reduceMotion) this.hitstopTimer = 0.045;
    this.bannerText = 'EXPRESS LANE! CALM & FAST!';
    this.bannerTone = 'express';
    this.bannerClearTimer = 1.4;
    audio.playSlowMo(true);
    // Boost patience for everyone currently in queue!
    for (const p of this.passengers) {
      if (p.state === 'queue') {
        p.patience = Math.min(p.patienceMax, p.patience + p.patienceMax * 0.45);
      }
    }
    this.spawnParticles(0, 1.5, 1.2, '#22d3ee', 20);
    this.emitHud();
  }

  private chargeExpress(): void {
    if (this.expressTimer > 0) return;
    const prevReady = this.expressPoints >= this.expressTarget;
    this.expressPoints = Math.min(this.expressTarget, this.expressPoints + 1);
    if (!prevReady && this.expressPoints >= this.expressTarget) {
      this.addPopup(0, 2.2, 0.4, 'EXPRESS READY!', '#06b6d4', 'Tap ⚡ or Shift');
    }
  }

  private getQueuedPassengers(): ActivePassenger[] {
    return this.passengers
      .filter((p) => p.state === 'queue' || p.state === 'entering')
      .sort((a, b) => b.z - a.z);
  }

  private getTargetPassenger(): ActivePassenger | null {
    if (this.selectedId !== null) {
      const sel = this.passengers.find(
        (p) => p.id === this.selectedId && (p.state === 'queue' || p.state === 'entering'),
      );
      if (sel) return sel;
    }
    // Default to the front-most waiting passenger (same effortless flow as Luggage Rush!)
    const queued = this.getQueuedPassengers();
    return queued[0] ?? null;
  }

  public selectPassenger(id: number): void {
    if (this.phase !== 'active') return;
    const p = this.passengers.find((x) => x.id === id);
    if (!p) return;
    this.interactWithPassenger(p);
  }

  public setHoveredPassenger(id: number | null): void {
    if (this.hoveredPassengerId !== id) {
      this.hoveredPassengerId = id;
      this.emitHud();
    }
  }

  private interactWithPassenger(p: ActivePassenger): void {
    if (p.state === 'crew') {
      // Optional clear: clicking background transit staff sends them briskly aside with ZERO penalty!
      this.clearTransitStaff(p, p.x < 0 ? -1 : 1);
      return;
    }
    if (p.state !== 'queue' && p.state !== 'entering') return;

    if (p.asleep) {
      p.asleep = false;
      p.patience = Math.min(p.patienceMax, p.patience + 3.0);
      audio.playWakeUp();
      this.spawnParticles(p.x, 1.4, p.z, '#818cf8', 10);
      this.addPopup(p.x, 2.0, p.z, 'Awake!', '#6366f1');
      this.selectedId = p.id;
      this.emitHud();
      return;
    }

    if (!p.revealed) {
      p.revealed = true;
      audio.playMysteryReveal();
      this.spawnParticles(p.x, 1.4, p.z, '#a855f7', 10);
      this.addPopup(p.x, 2.0, p.z, `${p.city}!`, '#8a4df5', p.flight);
      this.selectedId = p.id;
      this.emitHud();
      return;
    }

    if (p.kind === 'security') {
      this.sendToSecurity(p);
      return;
    }

    this.selectedId = p.id;
    audio.playSelect();
    this.emitHud();
  }

  /** Optionally clear a background transit staff member off the concourse faster (zero penalty, zero score impact). */
  private clearTransitStaff(p: ActivePassenger, sideDir: -1 | 1): void {
    p.state = 'crew_clear';
    p.waypoints = [{ x: sideDir * (this.isPortrait ? 3.2 : 5.2), z: p.z + 1.2 }];
    audio.playSelect();
    this.addPopup(p.x, 1.75, p.z, 'Cleared!', '#64748b');
    this.emitHud();
  }

  public directSelectedToGate(gateId: string): void {
    if (this.phase !== 'active') return;
    const gate = this.gates.find((g) => g.def.id === gateId);
    if (!gate) return;
    const p = this.getTargetPassenger();
    if (!p) {
      gate.pulseRight = 0.18;
      return;
    }
    if (p.asleep) {
      p.asleep = false;
      audio.playWakeUp();
      this.addPopup(p.x, 2.0, p.z, 'Woke up!', '#6366f1');
      return;
    }
    if (!p.revealed) {
      p.revealed = true;
      audio.playMysteryReveal();
      this.addPopup(p.x, 2.0, p.z, `${p.city}!`, '#8a4df5', p.flight);
      return;
    }
    this.sendPassengerToGate(p, gate);
  }

  public sendActiveToSecurity(): void {
    if (this.phase !== 'active') return;
    const target =
      this.passengers.find(
        (p) =>
          p.id === this.selectedId &&
          p.kind === 'security' &&
          (p.state === 'queue' || p.state === 'entering'),
      ) ??
      this.passengers.find(
        (p) => p.kind === 'security' && (p.state === 'queue' || p.state === 'entering'),
      );
    if (!target) return;
    this.sendToSecurity(target);
  }

  private clearPassengers(): void {
    for (const p of this.passengers) {
      this.passengersGroup.remove(p.visual.group);
    }
    this.passengers = [];
    this.draggingPassenger = null;
    this.selectedId = null;
  }

  private reassignQueueSlots(): void {
    const queued = this.getQueuedPassengers();
    queued.forEach((p, idx) => {
      p.slotIndex = idx;
    });
  }

  private spawnPassenger(): void {
    const openGates = this.gates.filter((g) => g.status === 'boarding');
    const candidateGates = openGates.length > 0 ? openGates : this.gates;
    let gate = candidateGates[Math.floor(Math.random() * candidateGates.length)];
    if (gate.def.id === this.lastGateId && candidateGates.length > 1 && Math.random() < 0.65) {
      gate = candidateGates[Math.floor(Math.random() * candidateGates.length)];
    }
    this.lastGateId = gate.def.id;

    let kind: PassengerKind = 'normal';
    const hasBgCrewOnScreen = this.passengers.some((x) => x.state === 'crew' || x.state === 'crew_clear');
    const pool = this.stage.specialPool;
    const nonStaffSpecials = pool.filter(
      (k) => k !== 'normal' && k !== 'crew' && k !== 'crew_flight',
    );

    if (!this.introSpawned && this.stage.introduces && this.spawnedCount === 2) {
      this.introSpawned = true;
      kind = this.stage.introduces;
    } else if (this.spawnedCount >= 1) {
      const roll = Math.random();
      if (
        !this.lastWasStaff &&
        !hasBgCrewOnScreen &&
        pool.includes('crew') &&
        roll < 0.09
      ) {
        kind = 'crew';
      } else if (
        !this.lastWasStaff &&
        pool.includes('crew_flight') &&
        roll >= 0.09 &&
        roll < 0.17
      ) {
        kind = 'crew_flight';
      } else if (
        nonStaffSpecials.length > 0 &&
        roll >= 0.17 &&
        roll < (this.finalRushActive ? 0.44 : 0.36)
      ) {
        kind = nonStaffSpecials[Math.floor(Math.random() * nonStaffSpecials.length)];
      }
    }
    this.lastWasStaff = kind === 'crew' || kind === 'crew_flight';

    const spriteSpec = pickPassengerSprite(kind);
    const visual = buildPassengerStandee(spriteSpec.url, kind, spriteSpec.scale);
    const startX = (Math.random() - 0.5) * 0.45;
    visual.group.position.set(startX, 0.12, this.entryZ);
    this.passengersGroup.add(visual.group);

    // Automatic glass sliding entrance doors part as the traveler walks through!
    this.doorOpen = 1.2;

    const isBgCrew = kind === 'crew';
    // Background transit staff are ambient — they do not consume the stage's passenger quota
    if (!isBgCrew) {
      this.spawnedCount++;
    }

    const formats = this.stage.passFormats;
    const format: PassFormat =
      isBgCrew || kind === 'crew_flight'
        ? 'city'
        : formats[Math.floor(Math.random() * formats.length)];

    const basePat = this.stage.patience;
    const patienceMax =
      kind === 'vip' ? basePat * 0.8 : basePat;

    const queuedCount = this.getQueuedPassengers().length;

    const p: ActivePassenger = {
      id: this.nextPassengerId++,
      kind,
      format,
      targetGateId: isBgCrew ? '__crew__' : gate.def.id,
      city: isBgCrew ? 'STAFF' : gate.dest.city,
      flag: isBgCrew ? '✈' : gate.dest.flag,
      flight: isBgCrew ? 'STAFF' : gate.flight,
      color: isBgCrew ? '#334155' : gate.def.color,
      textColor: isBgCrew ? '#ffffff' : gate.def.textColor,
      shape: gate.def.shape,
      revealed: kind !== 'lost',
      asleep: false,
      seatsNeeded: 1,
      visual,
      speedMult: spriteSpec.speedMult,
      x: startX,
      y: 0.12,
      z: this.entryZ,
      slotIndex: isBgCrew ? -1 : queuedCount,
      state: isBgCrew ? 'crew' : 'entering',
      seatIndex: 0,
      walkT: 0,
      scanTimer: 0,
      waypoints: [],
      walkStartX: startX,
      walkStartZ: this.entryZ,
      walkEndX: startX,
      walkEndZ: this.entryZ,
      patience: patienceMax,
      patienceMax,
      bobPhase: Math.random() * Math.PI * 2,
      jitterX: (Math.random() - 0.5) * 0.62,
    };

    this.passengers.push(p);
    if (!isBgCrew && this.selectedId === null) {
      this.selectedId = p.id;
    }
  }

  private sendPassengerToGate(p: ActivePassenger, gate: GateRuntime): void {
    if (gate.status === 'delayed') {
      audio.playScanBeep(false);
      gate.pulseWrong = 0.45;
      this.addPopup(gate.xDir * 3.0, 2.0, gate.z, 'GATE DELAYED!', '#0ea5e9', 'Wait for clearance');
      return;
    }
    if (gate.status !== 'boarding') {
      audio.playScanBeep(false);
      this.addPopup(gate.xDir * 3.0, 2.0, gate.z, 'BOARDING NEXT!', '#f59e0b');
      return;
    }

    const wrong = p.targetGateId !== gate.def.id;
    p.state = 'walking';
    p.targetGate = gate;
    p.wrongGate = wrong;
    p.walkT = 0;
    p.walkStartX = p.x;
    p.walkStartZ = p.z;
    p.seatIndex = gate.seatsFilled;
    p.scanTimer = 0.42;

    // Physical 2-step walking path: (1) walk to the gate lane entrance, (2) turn & align straight into the gate!
    const laneEntryX = gate.xDir * (this.isPortrait ? 0.95 : 1.55);
    const gateScanX = gate.xDir * (this.isPortrait ? 2.15 : 4.05);
    p.waypoints = [];
    if (Math.abs(p.z - gate.z) > 0.35) {
      p.waypoints.push({ x: laneEntryX, z: gate.z });
    }
    p.waypoints.push({ x: gateScanX, z: gate.z });
    p.walkEndX = gateScanX;
    p.walkEndZ = gate.z;

    if (this.selectedId === p.id) this.selectedId = null;
    this.reassignQueueSlots();

    if (!wrong) {
      gate.pulseRight = 0.55;
      audio.playScanBeep(true);
      this.chain++;
      this.bestChain = Math.max(this.bestChain, this.chain);
      this.boardedCount++;
      this.chargeExpress();

      let pts = 110 + Math.min(110, (this.chain - 1) * 12);
      if (this.stage.twist === 'night_shift') pts = Math.round(pts * 1.2);
      const rushBonus = this.stage.twist === 'rush_hour' && this.twistActiveTimer > 0;
      if (rushBonus) pts += 30;

      let sub: string | undefined = rushBonus
        ? 'RUSH +30!'
        : this.chain >= 3
          ? `×${this.chain} streak!`
          : undefined;
      let col = '#10b981';

      if (p.kind === 'vip') {
        this.vipSeated++;
        pts *= 2;
        sub = 'VIP 2×!';
        col = '#f59e0b';
      } else if (p.kind === 'crew_flight') {
        pts += 40;
        sub = 'CREW BOARDED +40!';
        col = '#2563eb';
      }

      if (!this.feverActive && this.chain >= 5) {
        this.feverActive = true;
        this.feverTriggered = true;
        if (!this.reduceMotion) this.hitstopTimer = 0.045;
        this.bannerText = 'FEVER ×2 BOARDING!';
        this.bannerTone = 'fever';
        this.bannerClearTimer = 1.4;
        this.spawnParticles(p.x, 1.5, p.z, '#ffcf2e', 18);
      } else if (this.chain === 10) {
        if (!this.reduceMotion) this.hitstopTimer = 0.045;
        this.bannerText = '×10 GATE MASTER!';
        this.bannerTone = 'fever';
        this.bannerClearTimer = 1.5;
        this.spawnParticles(p.x, 1.6, p.z, '#ffd036', 24);
      }

      if (this.feverActive) {
        pts *= 2;
        sub = sub ? `FEVER · ${sub}` : 'FEVER 2×!';
        col = '#f59e0b';
      }

      const golden = this.stage.twist === 'golden_hour' && this.twistActiveTimer > 0;
      const baseCoins = this.feverActive ? 10 : p.kind === 'vip' ? 9 : 5;
      this.coinsEarned += golden ? baseCoins * 2 : baseCoins;
      this.score += pts;

      audio.playCorrect(this.chain, p.kind === 'vip' || this.feverActive);
      this.spawnParticles(gate.xDir * 3.6, 1.0, gate.z, this.feverActive ? '#ffcf2e' : gate.def.color, 10);
      this.addPopup(gate.xDir * 3.1, 1.95, gate.z, `+${pts}`, col, sub);

      // Fill gate seats & check if flight is full for takeoff!
      gate.seatsFilled = Math.min(gate.seatsTotal, gate.seatsFilled + p.seatsNeeded);
      if (gate.seatsFilled >= gate.seatsTotal) {
        this.triggerFlightDeparture(gate);
      }
      this.checkEndlessMilestone();
    } else {
      gate.pulseWrong = 0.7;
      audio.playScanBeep(false);
      this.burnBoardingPass(
        gate.xDir * 3.2,
        gate.z,
        p.kind === 'security' ? 'Send to Passport Control!' : `Wrong gate! Wanted ${p.city}`,
      );
    }

    this.processedCount++;
    this.maybeTriggerFinalRush();
    this.checkStageOutcome();
    this.emitHud();
  }

  private triggerFlightDeparture(gate: GateRuntime): void {
    gate.status = 'departing';
    gate.statusTimer = 2.6;
    gate.statusMax = 2.6;
    this.flightsDeparted++;
    const bonus = this.feverActive ? 400 : 250;
    this.score += bonus;
    this.coinsEarned += 15;
    audio.playBoardingComplete();
    audio.playTakeoff();
    this.spawnParticles(gate.xDir * 5.2, 1.2, gate.z, '#ffcf2e', 20);
    this.addPopup(gate.xDir * 3.8, 2.5, gate.z, `FLIGHT ${gate.flight} DEPARTED!`, '#ffbf21', `+${bonus} · +15🪙`);

    // Seated passengers at this gate board the jetbridge
    for (const p of this.passengers) {
      if (p.targetGate === gate && (p.state === 'seated' || p.state === 'walking') && !p.wrongGate) {
        p.state = 'boarding';
        p.walkT = 0;
      }
    }
  }

  private sendToSecurity(p: ActivePassenger): void {
    p.state = 'security_walk';
    p.walkT = 0;
    p.walkStartX = p.x;
    p.walkStartZ = p.z;
    p.walkEndX = 0;
    p.walkEndZ = this.securityZ;
    if (this.selectedId === p.id) this.selectedId = null;
    this.reassignQueueSlots();

    this.chain++;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.boardedCount++;
    this.securityCaught++;
    this.chargeExpress();

    let pts = 140 + Math.min(80, (this.chain - 1) * 10);
    if (this.feverActive) pts *= 2;
    this.score += pts;
    this.coinsEarned += this.feverActive ? 12 : 8;
    audio.playStamp();
    audio.playRejectGood();
    this.spawnParticles(0, 1.0, this.securityZ - 0.5, '#10b981', 14);
    this.addPopup(0, 2.0, this.securityZ - 0.6, `+${pts}`, '#10b981', 'PASSPORT CHECKED!');

    this.processedCount++;
    this.checkEndlessMilestone();
    this.maybeTriggerFinalRush();
    this.checkStageOutcome();
    this.emitHud();
  }

  private burnBoardingPass(x: number, z: number, reason: string): void {
    this.chain = 0;
    this.feverActive = false;
    if (this.passesLeft <= 0) return;
    this.passesLeft--;
    this.rippingPassIndex = this.passesLeft;
    this.ripClearTimer = 0.95;
    audio.playPaperRip();
    this.shakeTime = this.reduceMotion ? 0 : 0.3;
    this.shakeMag = 0.24;
    this.spawnParticles(x, 1.0, z, '#ef2c56', 14);
    this.addPopup(x, 2.05, z, 'Pass ripped!', '#ef2c56', reason);
  }

  private maybeTriggerFinalRush(): void {
    if (this.stage.isEndless || this.finalRushActive || this.passesLeft <= 0) return;
    const threshold = Math.floor(this.stage.totalPassengers * 0.72);
    if (this.processedCount >= threshold && this.processedCount < this.stage.totalPassengers) {
      this.finalRushActive = true;
      this.bannerText = 'FINAL BOARDING CALL!';
      this.bannerTone = 'rush';
      this.bannerClearTimer = 1.5;
      audio.playAirportChime(1, 0.34);
    }
  }

  private checkEndlessMilestone(): void {
    if (!this.stage.isEndless) return;
    if (this.boardedCount >= this.endlessMilestone) {
      this.bannerText = `${this.endlessMilestone} BOARDED! RUSH UP!`;
      this.bannerTone = 'rush';
      this.bannerClearTimer = 1.5;
      audio.playTurboSurge();
      this.spawnParticles(0, 1.7, 0.8, '#ff7a29', 18);
      this.endlessMilestone += 12;
    }
  }

  private buildTelemetry(): RunTelemetry {
    return {
      boarded: this.boardedCount,
      flightsDeparted: this.flightsDeparted,
      vipSeated: this.vipSeated,
      securityCaught: this.securityCaught,
      maxChain: this.bestChain,
      feverTriggered: this.feverTriggered,
    };
  }

  private checkStageOutcome(loseReason?: string): void {
    if (this.phase === 'won' || this.phase === 'lost') return;

    if (this.passesLeft <= 0) {
      this.phase = 'lost';
      audio.setMusicMode('ambient');
      audio.playLose();
      const xpEarned = Math.max(12, this.boardedCount * 7);
      this.callbacks.onStageComplete({
        won: false,
        score: this.score,
        targetScore: this.stage.targetScore,
        targetChain: this.stage.targetChain,
        correct: this.boardedCount,
        total: this.stage.isEndless ? this.processedCount : this.stage.totalPassengers,
        bestChain: this.bestChain,
        passesLeft: 0,
        stars: 0,
        breakdown: { passesStars: 0, scoreStar: false, chainStar: false },
        coinsEarned: Math.max(5, Math.floor(this.coinsEarned * (this.stage.isEndless ? 0.85 : 0.4))),
        newRecord: false,
        newUnlock: false,
        isEndless: Boolean(this.stage.isEndless),
        isBoss: Boolean(this.stage.isBoss),
        xpEarned,
        telemetry: this.buildTelemetry(),
        reason: loseReason ?? 'Too many missed connections',
      });
      this.emitHud();
      return;
    }

    if (!this.stage.isEndless && this.processedCount >= this.stage.totalPassengers) {
      this.phase = 'won';
      audio.setMusicMode('ambient');
      audio.playWin();
      this.spawnParticles(0, 2.0, 1.0, '#ffd036', 28);

      const passesStars = Math.max(1, Math.min(3, this.passesLeft));
      const scoreStar = this.score >= this.stage.targetScore;
      const chainStar = this.bestChain >= this.stage.targetChain;
      const stars = Math.min(5, passesStars + (scoreStar ? 1 : 0) + (chainStar ? 1 : 0));
      const bossBonus = this.stage.isBoss ? 100 : 0;
      const clearCoins = 45 + this.coinsEarned + (stars === 5 ? 50 : 0) + bossBonus;
      const xpEarned = this.boardedCount * 7 + 45 + (this.stage.isBoss ? 65 : 0) + (stars === 5 ? 30 : 0);

      this.callbacks.onStageComplete({
        won: true,
        score: this.score,
        targetScore: this.stage.targetScore,
        targetChain: this.stage.targetChain,
        correct: this.boardedCount,
        total: this.stage.totalPassengers,
        bestChain: this.bestChain,
        passesLeft: this.passesLeft,
        stars,
        breakdown: { passesStars, scoreStar, chainStar },
        coinsEarned: clearCoins,
        newRecord: false,
        newUnlock: false,
        isEndless: false,
        isBoss: Boolean(this.stage.isBoss),
        xpEarned,
        telemetry: this.buildTelemetry(),
      });
      this.emitHud();
    }
  }

  private spawnParticles(x: number, y: number, z: number, color: string, count: number): void {
    if (this.reduceMotion) return;
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.fxGroup.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 3.4;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 2.4 + Math.random() * 3.2,
        vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
      });
    }
  }

  private addPopup(x: number, y: number, z: number, text: string, color: string, subtext?: string): void {
    const pt = this.projectPoint(x, y, z);
    this.popups.push({
      id: this.nextPopupId++,
      x: pt.x,
      y: pt.y,
      text,
      subtext,
      color,
      life: 0.95,
    });
  }

  private projectPoint(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1 && v.x > -1.25 && v.x < 1.25 && v.y > -1.25 && v.y < 1.25,
    };
  }

  private setNDC(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'active') return;
    this.setNDC(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    // 1. Clicked a passenger standee?
    const interactable = this.passengers.filter(
      (p) => p.state === 'queue' || p.state === 'entering' || p.state === 'crew',
    );
    const groups = interactable.map((p) => p.visual.group);
    const hits = this.raycaster.intersectObjects(groups, true);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const found = interactable.find((p) => {
        let cur: THREE.Object3D | null = hitObj;
        while (cur) {
          if (cur === p.visual.group) return true;
          cur = cur.parent;
        }
        return false;
      });
      if (found) {
        this.draggingPassenger = found;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragMoved = false;
        return;
      }
    }

    // 2. Clicked Passport Control booth?
    if (this.raycaster.intersectObject(this.securityHitMesh, false).length > 0) {
      this.sendActiveToSecurity();
      return;
    }

    // 3. Clicked a Gate bay directly?
    const gateMeshes = this.gates.map((g) => g.hitMesh);
    const gateHits = this.raycaster.intersectObjects(gateMeshes, false);
    if (gateHits.length > 0) {
      const gid = gateHits[0].object.userData.gateId as string;
      this.directSelectedToGate(gid);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.phase !== 'active') return;
    if (this.draggingPassenger) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.hypot(dx, dy) > 12) this.dragMoved = true;

      if (Math.abs(dx) > 28) {
        const side: 'left' | 'right' = dx < 0 ? 'left' : 'right';
        const cands = this.gates.filter((g) => g.def.side === side);
        if (cands.length > 0) {
          cands.sort((a, b) => Math.abs(a.z - this.draggingPassenger!.z) - Math.abs(b.z - this.draggingPassenger!.z));
          this.hoveredGateId = cands[0].def.id;
        }
      } else {
        this.hoveredGateId = null;
      }
      return;
    }

    // Hovering over a passenger in the 3D scene reveals their full destination bubble above their head
    this.setNDC(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const interactable = this.passengers.filter(
      (p) => p.state === 'queue' || p.state === 'entering' || p.state === 'crew',
    );
    const hits = this.raycaster.intersectObjects(
      interactable.map((p) => p.visual.group),
      true,
    );
    let nextHover: number | null = null;
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const found = interactable.find((p) => {
        let cur: THREE.Object3D | null = hitObj;
        while (cur) {
          if (cur === p.visual.group) return true;
          cur = cur.parent;
        }
        return false;
      });
      if (found) nextHover = found.id;
    }
    this.hoveredPassengerId = nextHover;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.draggingPassenger) return;
    const p = this.draggingPassenger;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    this.draggingPassenger = null;
    this.hoveredGateId = null;

    if (this.phase !== 'active') return;

    if (!this.dragMoved) {
      this.interactWithPassenger(p);
      return;
    }

    if (p.state === 'crew') {
      // Optional drag/swipe to clear background transit staff faster — zero penalty, zero score impact!
      this.clearTransitStaff(p, dx < 0 ? -1 : 1);
      return;
    }

    if (p.state !== 'queue' && p.state !== 'entering') return;

    if (dy > 52 && p.kind === 'security') {
      this.sendToSecurity(p);
      return;
    }

    if (Math.abs(dx) > 36) {
      if (p.asleep || !p.revealed) {
        this.interactWithPassenger(p);
        return;
      }
      const side: 'left' | 'right' = dx < 0 ? 'left' : 'right';
      const cands = this.gates.filter((g) => g.def.side === side);
      if (cands.length > 0) {
        cands.sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z));
        this.sendPassengerToGate(p, cands[0]);
      }
    }
  };

  private onKeyDown(e: KeyboardEvent): void {
    if (this.phase !== 'active') return;
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'x' || key === 'arrowdown') {
      e.preventDefault();
      this.sendActiveToSecurity();
      return;
    }
    if (key === 'shift' || key === 'q') {
      e.preventDefault();
      this.activateExpressLane();
      return;
    }
    if (key === 'w' || key === 'e') {
      // Quick wake / reveal front passenger
      const p = this.getTargetPassenger();
      if (p && (p.asleep || !p.revealed)) {
        e.preventDefault();
        this.interactWithPassenger(p);
      }
      return;
    }
    if (key === 'arrowleft' || key === 'a') {
      if (this.gates.length === 2) {
        e.preventDefault();
        this.directSelectedToGate(this.gates[0].def.id);
      }
      return;
    }
    if (key === 'arrowright' || key === 'd') {
      if (this.gates.length === 2) {
        e.preventDefault();
        this.directSelectedToGate(this.gates[1].def.id);
      }
      return;
    }
    const num = Number(key);
    if (num >= 1 && num <= this.gates.length) {
      e.preventDefault();
      this.directSelectedToGate(this.gates[num - 1].def.id);
    }
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;

    const wantPortrait = aspect < 0.85;
    if (wantPortrait !== this.isPortrait) {
      this.isPortrait = wantPortrait;
      if (this.gates.length > 0) {
        this.rebuildGates(this.stage);
        this.rebuildAirportProps(this.stage);
      }
    }

    if (aspect < 0.62) {
      // Balanced portrait phone framing: concourse, sliding glass boarding doors, jet bridges & shops all visible!
      this.baseCamPos.set(0, 17.6, 11.4);
      this.baseCamLook.set(0, 0, 0.75);
    } else if (aspect < 0.85) {
      this.baseCamPos.set(0, 16.0, 10.6);
      this.baseCamLook.set(0, 0, 0.75);
    } else {
      // Wide panoramic desktop / landscape framing
      this.baseCamPos.set(0, 15.6, 12.6);
      this.baseCamLook.set(0, 0, 0.85);
    }
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseCamLook);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private triggerTwistEvent(): void {
    const twist = this.stage.twist;
    if (twist === 'rush_hour') {
      this.twistActiveTimer = 7.5;
      this.bannerText = 'RUSH HOUR! +30 BONUS!';
      this.bannerTone = 'rush';
      this.bannerClearTimer = 1.6;
      audio.playTurboSurge();
    } else if (twist === 'golden_hour') {
      this.twistActiveTimer = 8.5;
      this.bannerText = 'GOLDEN HOUR! 2× COINS!';
      this.bannerTone = 'golden';
      this.bannerClearTimer = 1.6;
      audio.playAirportChime(1, 0.34);
    } else if (twist === 'gate_change' && this.gates.length >= 2) {
      // Swap destinations between two open boarding gates and update waiting passengers' targetGateId!
      const open = this.gates.filter((g) => g.status === 'boarding');
      if (open.length >= 2) {
        const gA = open[0];
        const gB = open[open.length - 1];
        const tmpDest = gA.dest;
        const tmpFlight = gA.flight;
        gA.dest = gB.dest;
        gA.flight = gB.flight;
        gB.dest = tmpDest;
        gB.flight = tmpFlight;
        gA.flipTimer = 0.7;
        gB.flipTimer = 0.7;
        this.refreshGateFloorSticker(gA);
        this.refreshGateFloorSticker(gB);

        for (const p of this.passengers) {
          if (p.state === 'queue' || p.state === 'entering') {
            if (p.targetGateId === gA.def.id) {
              p.targetGateId = gB.def.id;
              p.color = gB.def.color;
              p.textColor = gB.def.textColor;
              p.shape = gB.def.shape;
            } else if (p.targetGateId === gB.def.id) {
              p.targetGateId = gA.def.id;
              p.color = gA.def.color;
              p.textColor = gA.def.textColor;
              p.shape = gA.def.shape;
            }
          }
        }
        audio.playFlap();
        audio.playAirportChime(0, 0.28);
        this.bannerText = `GATE CHANGE: ${gA.def.label} ⇄ ${gB.def.label}!`;
        this.bannerTone = 'gate';
        this.bannerClearTimer = 1.9;
      }
      this.twistCycleTimer = 15.0;
    } else if (twist === 'delays') {
      const open = this.gates.filter((g) => g.status === 'boarding');
      if (open.length >= 2) {
        const g = open[Math.floor(Math.random() * open.length)];
        g.status = 'delayed';
        g.statusTimer = 5.5;
        g.statusMax = 5.5;
        audio.playAirportChime(1, 0.26);
        this.bannerText = `GATE ${g.def.label} DELAYED!`;
        this.bannerTone = 'normal';
        this.bannerClearTimer = 1.6;
      }
      this.twistCycleTimer = 14.5;
    }
  }

  private loop = (now: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    let simDt = dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      simDt = dt * 0.15;
    }

    if (this.expressTimer > 0 && this.phase === 'active') {
      this.expressTimer = Math.max(0, this.expressTimer - dt);
      if (this.expressTimer <= 0) audio.playSlowMo(false);
    }

    // Animate ambient props (roof fan, entry doors, passing plane shadow, walkway chevrons)
    this.roofFan.rotation.y += dt * 3.4;
    this.doorOpen = Math.max(0, this.doorOpen - dt * 1.8);
    const slide = this.doorOpen * 0.92;
    this.doorLeft.position.x = -0.6 - slide;
    this.doorRight.position.x = 0.6 + slide;

    if (!this.reduceMotion) {
      this.planeShadowT += dt * 0.11;
      if (this.planeShadowT > 2.2) this.planeShadowT = -2.2;
      this.planeShadow.position.set(this.planeShadowT * 10, 0.08, -this.planeShadowT * 6);
    }

    // FEVER golden concourse rails
    if (this.feverActive) {
      const pulse = 0.55 + Math.sin(this.elapsed * 9) * 0.25;
      this.railGoldMat.emissive.set('#ffb800');
      this.railGoldMat.emissiveIntensity = pulse;
    } else if (this.expressTimer > 0) {
      this.railGoldMat.emissive.set('#22d3ee');
      this.railGoldMat.emissiveIntensity = 0.5;
    } else {
      this.railGoldMat.emissive.set('#000000');
      this.railGoldMat.emissiveIntensity = 0;
    }

    // Timers
    if (this.bannerClearTimer > 0) {
      this.bannerClearTimer -= dt;
      if (this.bannerClearTimer <= 0) this.bannerText = null;
    }
    if (this.ripClearTimer > 0) {
      this.ripClearTimer -= dt;
      if (this.ripClearTimer <= 0) this.rippingPassIndex = null;
    }

    // Countdown before shift starts
    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.phase = 'active';
        this.bannerText = null;
        this.spawnTimer = 0.25;
      }
    }

    // Active simulation
    if (this.phase === 'active') {
      // Twists
      if (this.stage.twist !== 'none' && this.stage.twist !== 'night_shift') {
        if (this.twistActiveTimer > 0) {
          this.twistActiveTimer = Math.max(0, this.twistActiveTimer - simDt);
          if (this.twistActiveTimer <= 0) this.twistCycleTimer = 12.5;
        } else {
          this.twistCycleTimer -= simDt;
          if (this.twistCycleTimer <= 0) this.triggerTwistEvent();
        }
      }

      // Spawning passengers
      const canSpawnMore = this.stage.isEndless || this.spawnedCount < this.stage.totalPassengers;
      const queuedNow = this.getQueuedPassengers().length;

      if (canSpawnMore) {
        const rushMult =
          (this.finalRushActive ? 0.78 : 1.0) *
          (this.stage.twist === 'rush_hour' && this.twistActiveTimer > 0 ? 0.76 : 1.0) *
          (this.stage.isEndless ? Math.max(0.55, 1 - this.boardedCount * 0.008) : 1.0);
        this.spawnTimer -= simDt;
        if (this.spawnTimer <= 0) {
          if (queuedNow >= this.stage.queueCapacity) {
            // Queue is full! Give a brief overcrowding grace, then rip a pass
            this.overflowTimer += 0.8;
            if (this.overflowTimer >= 1.6) {
              this.overflowTimer = 0;
              this.burnBoardingPass(0, 1.5, 'Terminal overcrowded!');
              this.checkStageOutcome('Terminal overcrowded!');
            }
            this.spawnTimer = 1.1;
          } else {
            this.overflowTimer = 0;
            this.spawnPassenger();
            this.spawnTimer = this.stage.spawnInterval * rushMult;
          }
        }
      }

      this.updateGates(simDt);
      this.updatePassengers(simDt);
    }

    this.updateParticles(dt);
    this.updatePopups(dt);

    // Camera shake
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const s = this.shakeMag * (this.shakeTime / 0.3);
      this.camera.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * s,
        this.baseCamPos.y + (Math.random() - 0.5) * s * 0.5,
        this.baseCamPos.z,
      );
    } else {
      this.camera.position.copy(this.baseCamPos);
    }
    this.camera.lookAt(this.baseCamLook);

    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  };

  private refreshGateFloorSticker(g: GateRuntime): void {
    g.floorStickerMat.map?.dispose();
    g.floorStickerMat.map = createGateFloorStickerTexture(
      g.def.label,
      g.dest.city,
      g.dest.flag,
      g.def.color,
      g.def.side,
    );
    g.floorStickerMat.needsUpdate = true;
  }

  private updateGates(dt: number): void {
    for (const g of this.gates) {
      g.pulseRight = Math.max(0, g.pulseRight - dt);
      g.pulseWrong = Math.max(0, g.pulseWrong - dt);
      g.flipTimer = Math.max(0, g.flipTimer - dt);

      // Sliding glass boarding doors smoothly part as passengers walk through into the jet bridge!
      g.doorOpen = Math.max(0, g.doorOpen - dt * 1.15);
      const doorSlide = Math.min(1, g.doorOpen * 1.4) * 0.52;
      g.doorL.position.z = -0.45 - doorSlide;
      g.doorR.position.z = 0.45 + doorSlide;

      // Automated e-Gate scanner LED reflects green/red/amber boarding feedback
      if (g.pulseWrong > 0) {
        g.scannerMat.color.set('#ef2c56');
      } else if (g.pulseRight > 0) {
        g.scannerMat.color.set('#4ade80');
      } else if (g.status === 'delayed') {
        g.scannerMat.color.set('#f59e0b');
      } else {
        g.scannerMat.color.set('#22c55e');
      }

      if (g.status === 'departing') {
        g.statusTimer -= dt;
        const p = 1 - Math.max(0, g.statusTimer / g.statusMax);
        // Jet bridge gently retracts from the aircraft door before pushback & takeoff
        const retract = Math.min(1, p * 3.2);
        g.jetBridgeGroup.position.x = g.jetBridgeBaseX - g.xDir * retract * 0.42;
        // Airplane glides away along the tarmac and lifts off!
        const push = Math.max(0, (p - 0.12) / 0.88);
        g.planeGroup.position.x = g.planeBaseX + g.xDir * push * push * 7.5;
        g.planeGroup.position.y = 0.04 + Math.max(0, push - 0.35) * 4.5;
        if (g.statusTimer <= 0) {
          // Next flight arrives at this gate!
          g.status = 'arriving';
          g.statusTimer = 1.4;
          g.statusMax = 1.4;
          g.seatsFilled = 0;
          const used = new Set(this.gates.map((og) => og.dest.id));
          g.dest = this.nextDestination(used);
          g.flight = generateFlightCode(this.flightCounter++);
          g.flipTimer = 0.65;
          this.refreshGateFloorSticker(g);
          audio.playFlap();
          // Re-sync any queued passengers whose target was this gate
          for (const pax of this.passengers) {
            if ((pax.state === 'queue' || pax.state === 'entering') && pax.targetGateId === g.def.id) {
              pax.city = g.dest.city;
              pax.flag = g.dest.flag;
              pax.flight = g.flight;
            }
          }
        }
      } else if (g.status === 'arriving') {
        g.statusTimer -= dt;
        const p = 1 - Math.max(0, g.statusTimer / g.statusMax);
        const ease = 1 - Math.pow(1 - p, 3);
        g.planeGroup.position.x = g.planeBaseX + g.xDir * (1 - ease) * 5.2;
        g.planeGroup.position.y = 0.04;
        g.jetBridgeGroup.position.x = g.jetBridgeBaseX - g.xDir * (1 - ease) * 0.42;
        if (g.statusTimer <= 0) {
          g.status = 'boarding';
          g.planeGroup.position.set(g.planeBaseX, 0.04, g.planeBaseZ);
          g.jetBridgeGroup.position.x = g.jetBridgeBaseX;
        }
      } else if (g.status === 'delayed') {
        g.jetBridgeGroup.position.x = g.jetBridgeBaseX;
        g.statusTimer -= dt;
        if (g.statusTimer <= 0) {
          g.status = 'boarding';
          audio.playAirportChime(0, 0.22);
        }
      } else {
        g.jetBridgeGroup.position.x = g.jetBridgeBaseX;
      }
    }
  }

  private animatePassengerStride(
    p: ActivePassenger,
    moving: boolean,
    dirX: number,
    _dirZ: number,
    urgent = false,
  ): void {
    const v = p.visual;
    // Flip character sprite cleanly to face left or right toward their walking direction
    if (Math.abs(dirX) > 0.12) {
      const wantDir: 1 | -1 = dirX < 0 ? -1 : 1;
      if (v.facingDir !== wantDir) {
        v.facingDir = wantDir;
        v.spriteMesh.scale.x = v.baseWidth * wantDir;
      }
    }

    if (moving) {
      // True 4-frame hand-drawn walk cycle (0: Left step, 1: Passing, 2: Right step, 3: Passing)
      const frameIdx = Math.floor(p.bobPhase * 0.95) % 4;
      v.setFrame(frameIdx);
      // Grounded natural gait (zero hopping!)
      v.bodyPivot.rotation.z = 0;
      v.bodyPivot.position.y = 0.04;
    } else {
      // Standing / waiting at boarding check line or counter: hold clean passing/standing frame
      v.setFrame(1);
      v.bodyPivot.rotation.z = urgent ? Math.sin(this.elapsed * 12) * 0.045 : 0;
      v.bodyPivot.position.y = 0.04;
    }
  }

  private updatePassengers(dt: number): void {
    const expressMult = this.expressTimer > 0 ? 1.65 : 1.0;
    const patienceDrainMult = this.expressTimer > 0 ? 0.25 : 1.0;
    const toRemove: ActivePassenger[] = [];

    const activeSel = this.getTargetPassenger();
    if (activeSel) {
      this.activeRing.visible = true;
      this.activeRing.position.set(activeSel.x, 0.06, activeSel.z);
      const pulse = 1 + Math.sin(this.elapsed * 7) * 0.07;
      this.activeRing.scale.set(pulse, pulse, 1);
    } else {
      this.activeRing.visible = false;
    }

    for (const p of this.passengers) {
      if (p.state === 'crew') {
        // Background transit staff walking through the airport — ignoring them NEVER penalizes or affects score!
        const dz = dt * this.stage.walkSpeed * 0.62 * p.speedMult;
        p.z += dz;
        p.bobPhase += dz * 4.2;
        p.visual.group.position.set(p.x, p.y, p.z);
        this.animatePassengerStride(p, true, 0, 1);
        if (p.z > 5.4) {
          toRemove.push(p);
        }
        continue;
      }

      if (p.state === 'crew_clear') {
        // Player optionally clicked/dragged a background staff member to clear the area faster (zero score/penalty impact)
        const wp = p.waypoints[0];
        if (!wp) {
          toRemove.push(p);
          continue;
        }
        const dx = wp.x - p.x;
        const dz = wp.z - p.z;
        const dist = Math.hypot(dx, dz);
        const step = dt * Math.max(3.6, this.stage.walkSpeed * 1.6);
        if (dist <= step) {
          toRemove.push(p);
        } else {
          p.x += (dx / dist) * step;
          p.z += (dz / dist) * step;
          p.bobPhase += step * 4.4;
          p.visual.group.position.set(p.x, p.y, p.z);
          this.animatePassengerStride(p, true, dx, dz);
          if (dist < 1.2) {
            p.visual.group.scale.setScalar(Math.max(0.15, dist / 1.2));
          }
        }
        continue;
      }

      if (p.state === 'entering' || p.state === 'queue') {
        const walkersAhead = this.passengers.filter(
          (o) =>
            o.id !== p.id &&
            (o.state === 'entering' || o.state === 'queue') &&
            o.z > p.z &&
            Math.abs(o.x - p.x) < 0.85,
        );
        const minGapZ =
          walkersAhead.length > 0
            ? Math.min(...walkersAhead.map((o) => o.z)) - 0.92
            : 4.85;
        const stopZ = Math.min(4.85, minGapZ);

        const paceMult =
          (this.finalRushActive ? 1.14 : 1.0) *
          (this.stage.twist === 'rush_hour' && this.twistActiveTimer > 0 ? 1.16 : 1.0) *
          (p.kind === 'vip' ? 1.08 : 1.0);
        const walkStep = this.stage.walkSpeed * 0.45 * p.speedMult * paceMult * dt;

        const prevX = p.x;
        const prevZ = p.z;
        p.x += (p.jitterX - p.x) * Math.min(1, dt * 2.2);

        if (p.z < stopZ - 0.04) {
          p.z = Math.min(stopZ, p.z + walkStep);
          const distMoved = Math.hypot(p.x - prevX, p.z - prevZ);
          p.bobPhase += distMoved * 4.4;
          p.state = 'entering';
          this.animatePassengerStride(p, true, p.x - prevX, 1);
        } else {
          p.state = 'queue';
          const urgent = p.patience / p.patienceMax < 0.4;
          this.animatePassengerStride(p, false, 0, 1, urgent);
        }
        p.visual.group.position.set(p.x, p.y, p.z);

        // Late Boarding Pass auto-reveal halfway down the concourse
        if (!p.revealed && p.z >= 0.45) {
          p.revealed = true;
          audio.playMysteryReveal();
          this.spawnParticles(p.x, 1.3, p.z, '#a855f7', 8);
          this.addPopup(p.x, 1.85, p.z, `Pass: ${p.city}!`, '#8a4df5', 'Late reveal!');
        }

        if (p.state === 'queue') {
          p.patience -= dt * patienceDrainMult * (p.kind === 'vip' ? 1.2 : 1.0);
          if (p.patience <= 0) {
            p.state = 'leaving';
            p.walkT = 0;
            p.walkStartX = p.x;
            p.walkStartZ = p.z;
            if (this.selectedId === p.id) this.selectedId = null;
            audio.playGrumble();
            this.burnBoardingPass(p.x, p.z, 'Passenger missed boarding!');
            this.processedCount++;
            this.checkStageOutcome('Too many missed flights!');
          }
        }
        continue;
      }

      if (p.state === 'walking') {
        // Physical multi-waypoint walk: walk to the gate lane, turn smoothly, and align into the e-Gate (zero teleport!)
        const wp = p.waypoints[0];
        if (!wp) {
          p.state = 'scanning';
          p.scanTimer = 0.34;
          continue;
        }
        const dx = wp.x - p.x;
        const dz = wp.z - p.z;
        const dist = Math.hypot(dx, dz);
        const step = Math.max(2.4, this.stage.walkSpeed * 1.22) * p.speedMult * expressMult * dt;

        if (dist <= step) {
          p.x = wp.x;
          p.z = wp.z;
          p.bobPhase += dist * 4.4;
          p.waypoints.shift();
          this.animatePassengerStride(p, true, dx, dz);
        } else {
          p.x += (dx / dist) * step;
          p.z += (dz / dist) * step;
          p.bobPhase += step * 4.4;
          this.animatePassengerStride(p, true, dx, dz);
        }
        p.visual.group.position.set(p.x, p.y, p.z);

        if (p.waypoints.length === 0) {
          p.state = 'scanning';
          p.scanTimer = 0.34;
        }
        continue;
      }

      if (p.state === 'scanning') {
        p.scanTimer -= dt;
        const dirX = p.targetGate?.xDir ?? 1;
        this.animatePassengerStride(p, false, dirX, 0);
        if (p.scanTimer <= 0) {
          if (p.wrongGate || !p.targetGate) {
            toRemove.push(p);
          } else {
            // Automatic sliding glass boarding doors open as passenger walks straight into the 3D jet bridge!
            const g = p.targetGate;
            g.doorOpen = 1.25;
            p.state = 'to_seat';
            p.walkT = 0;
            p.walkStartX = p.x;
            p.walkStartZ = p.z;
            p.walkEndX = g.xDir * (this.isPortrait ? 4.35 : 6.75);
            p.walkEndZ = g.z;
          }
        }
        continue;
      }

      if (p.state === 'to_seat') {
        // Walk physically through the glass boarding doors straight down the jet bridge into the airplane!
        const prevX = p.x;
        const prevZ = p.z;
        p.walkT += dt * 1.15 * p.speedMult;
        const t = Math.min(1, p.walkT);
        const dx = p.walkEndX - p.walkStartX;
        const dz = p.walkEndZ - p.walkStartZ;
        p.x = p.walkStartX + dx * t;
        p.z = p.walkStartZ + dz * t;
        p.bobPhase += Math.hypot(p.x - prevX, p.z - prevZ) * 4.4;
        p.visual.group.position.set(p.x, p.y, p.z);
        this.animatePassengerStride(p, true, dx, dz);
        if (t > 0.55) {
          const fade = Math.max(0.08, 1 - ((t - 0.55) / 0.45) * 0.9);
          p.visual.group.scale.setScalar(fade);
        }
        if (t >= 1) {
          toRemove.push(p);
        }
        continue;
      }

      if (p.state === 'seated') {
        p.visual.bodyPivot.position.y = 0.02 + Math.sin(this.elapsed * 2.8 + p.id) * 0.015;
        continue;
      }

      if (p.state === 'boarding') {
        p.walkT += dt * 1.3;
        const dir = p.targetGate?.xDir ?? 1;
        const stepX = dir * dt * 3.0;
        p.x += stepX;
        p.bobPhase += Math.abs(stepX) * 4.2;
        p.visual.group.position.set(p.x, p.y, p.z);
        this.animatePassengerStride(p, true, dir, 0);
        p.visual.group.scale.setScalar(Math.max(0.05, 1 - p.walkT * 0.9));
        if (p.walkT >= 1) toRemove.push(p);
        continue;
      }

      if (p.state === 'security_walk') {
        p.walkT += dt * 2.2;
        const t = Math.min(1, p.walkT);
        p.x = p.walkStartX + (p.walkEndX - p.walkStartX) * t;
        p.z = p.walkStartZ + (p.walkEndZ - p.walkStartZ) * t;
        p.visual.group.position.set(p.x, p.y, p.z);
        p.visual.group.scale.setScalar(Math.max(0.05, 1 - t * 0.75));
        if (t >= 1) toRemove.push(p);
        continue;
      }

      if (p.state === 'leaving') {
        p.walkT += dt * 1.4;
        const dz = dt * 2.8;
        p.z -= dz;
        p.bobPhase += dz * 4.2;
        p.visual.group.position.set(p.x, p.y, p.z);
        this.animatePassengerStride(p, true, 0, -1);
        p.visual.group.scale.setScalar(Math.max(0.05, 1 - p.walkT));
        if (p.walkT >= 1) toRemove.push(p);
      }
    }

    for (const r of toRemove) {
      this.passengersGroup.remove(r.visual.group);
      const idx = this.passengers.indexOf(r);
      if (idx >= 0) this.passengers.splice(idx, 1);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 9.8 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 5;
      pt.mesh.rotation.y += dt * 6;
      const sc = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(sc);
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].life -= dt;
      this.popups[i].y -= dt * 36;
      if (this.popups[i].life <= 0) this.popups.splice(i, 1);
    }
  }

  private emitHud(): void {
    const activeSel = this.getTargetPassenger();
    const queued = this.getQueuedPassengers();
    const frontId = queued[0]?.id ?? null;

    const tags: ProjectedPassengerTag[] = [];
    for (const p of this.passengers) {
      if (
        p.state === 'boarding' ||
        p.state === 'security_walk' ||
        p.state === 'leaving' ||
        p.state === 'seated' ||
        p.state === 'scanning' ||
        p.state === 'to_seat' ||
        p.state === 'crew_clear'
      ) {
        continue;
      }
      const isSelected = p.id === activeSel?.id;
      const isHovered = p.id === this.hoveredPassengerId;
      // Clean zero-overlap design: full destination card pops ABOVE head for hovered/selected/front passenger!
      const expanded = isHovered || isSelected || p.id === frontId;
      const pt = this.projectPoint(p.x, expanded ? 1.85 : 1.52, p.z);
      const ratio = Math.max(0, Math.min(1, p.patience / p.patienceMax));
      tags.push({
        id: p.id,
        x: pt.x,
        y: pt.y,
        scale: isHovered || isSelected ? 1.04 : 0.92,
        visible: pt.visible,
        selected: isSelected,
        hovered: isHovered,
        expanded,
        isFront: p.id === frontId,
        kind: p.kind,
        format: p.format,
        revealed: p.revealed,
        asleep: p.asleep,
        city: p.city,
        flag: p.flag,
        flight: p.flight,
        color: p.color,
        textColor: p.textColor,
        shape: p.shape,
        patience: ratio,
        mood: ratio > 0.5 ? 'happy' : ratio > 0.25 ? 'meh' : 'angry',
        state: p.state === 'entering' ? 'walking' : p.state,
        bobPhase: p.bobPhase,
      });
    }

    const gateSigns: ProjectedGateSign[] = this.gates.map((g, idx) => {
      const pt = this.projectPoint(g.signAnchor.x, g.signAnchor.y, g.signAnchor.z);
      return {
        gateId: g.def.id,
        label: g.def.label,
        x: pt.x,
        y: pt.y,
        side: g.def.side,
        row: g.def.row,
        city: g.dest.city,
        flag: g.dest.flag,
        flight: g.flight,
        color: g.def.color,
        darkColor: g.def.darkColor,
        textColor: g.def.textColor,
        shape: g.def.shape,
        seatsFilled: g.seatsFilled,
        seatsTotal: g.seatsTotal,
        status: g.status,
        statusTimer: g.statusMax > 0 ? Math.max(0, g.statusTimer / g.statusMax) : 0,
        hotkey: String(idx + 1),
        pulseWrong: g.pulseWrong > 0,
        pulseRight: g.pulseRight > 0,
        flipping: g.flipTimer > 0,
        hovered: this.hoveredGateId === g.def.id,
      };
    });

    const departures: DepartureRow[] = this.gates.map((g) => ({
      flight: g.flight,
      city: g.dest.city,
      flag: g.dest.flag,
      gate: g.def.label,
      color: g.def.color,
      status: g.status,
    }));

    this.callbacks.onHudUpdate({
      score: this.score,
      chain: this.chain,
      bestChain: this.bestChain,
      passesLeft: this.passesLeft,
      rippingPassIndex: this.rippingPassIndex,
      boarded: this.boardedCount,
      processed: this.processedCount,
      totalPassengers: this.stage.totalPassengers,
      progress: this.stage.isEndless
        ? (this.boardedCount % 12) / 12
        : Math.min(1, this.processedCount / Math.max(1, this.stage.totalPassengers)),
      queueCount: queued.length,
      queueCapacity: this.stage.queueCapacity,
      crowded: queued.length >= this.stage.queueCapacity - 1,
      feverActive: this.feverActive,
      finalRushActive: this.finalRushActive,
      expressCharge: this.expressPoints / this.expressTarget,
      expressActive: this.expressTimer > 0,
      expressLeft: this.expressTimer / this.expressDuration,
      twistActive: this.stage.twist,
      isEndless: Boolean(this.stage.isEndless),
      isBoss: Boolean(this.stage.isBoss),
      coinsEarnedSoFar: this.coinsEarned,
      securityPending: false,
      selectedId: activeSel?.id ?? null,
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      tags,
      gateSigns,
      departures,
      securityAnchor: null,
      popups: this.popups.map(({ id, x, y, text, subtext, color }) => ({
        id,
        x,
        y,
        text,
        subtext,
        color,
      })),
    });
  }

  public dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.keyHandler);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
