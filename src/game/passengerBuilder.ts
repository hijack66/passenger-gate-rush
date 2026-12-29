import * as THREE from 'three';
import { resolveSpriteUrl } from './spriteAssets';
import type { PassengerKind } from './types';

export interface PassengerVisualHandle {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  spriteMesh: THREE.Mesh;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  halo?: THREE.Mesh;
  baseY: number;
  baseWidth: number;
  facingDir: 1 | -1;
}

export interface GateAgentVisualHandle {
  group: THREE.Group;
  spriteMesh: THREE.Mesh;
  scannerBeam: THREE.Mesh;
  baseY: number;
}

const textureCache = new Map<string, THREE.Texture>();
const aspectCache = new Map<string, { w: number; h: number }>();
const planeGeo = new THREE.PlaneGeometry(1, 1);
const shadowGeo = new THREE.CircleGeometry(0.56, 20);
const shadowMat = new THREE.MeshBasicMaterial({
  color: '#1b1d33',
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
});

const footGeo = new THREE.CapsuleGeometry(0.11, 0.16, 4, 8);
const footMat = new THREE.MeshToonMaterial({ color: '#1b1f3e' });
const footSoleMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

export function getPngTexture(rawUrl: string, onDims?: (w: number, h: number) => void): THREE.Texture {
  const url = resolveSpriteUrl(rawUrl);
  const cached = textureCache.get(url);
  if (cached) {
    const dims = aspectCache.get(url);
    if (dims && onDims) onDims(dims.w, dims.h);
    return cached;
  }
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;

  const img = new Image();
  img.onload = () => {
    tex.image = img;
    tex.needsUpdate = true;
    if (img.naturalWidth > 0) {
      aspectCache.set(url, { w: img.naturalWidth, h: img.naturalHeight });
      if (onDims) onDims(img.naturalWidth, img.naturalHeight);
    }
  };
  img.src = url;
  textureCache.set(url, tex);
  return tex;
}

const HALO_COLORS: Partial<Record<PassengerKind, string>> = {
  vip: '#ffcf2e',
  lost: '#a855f7',
  crew: '#475569',
};

function makeCartoonShoe(): THREE.Mesh {
  const shoe = new THREE.Mesh(footGeo, footMat);
  shoe.rotation.x = Math.PI / 2;
  shoe.castShadow = true;
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.34), footSoleMat);
  sole.position.set(0, -0.07, 0);
  shoe.add(sole);
  return shoe;
}

export function buildPassengerStandee(
  spriteUrl: string,
  kind: PassengerKind,
  scaleMult = 1.0,
): PassengerVisualHandle {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.05, 0.72, 1);
  shadow.position.y = 0.025;
  group.add(shadow);

  let halo: THREE.Mesh | undefined;
  const haloColor = HALO_COLORS[kind];
  if (haloColor) {
    halo = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.78, 28),
      new THREE.MeshBasicMaterial({
        color: haloColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.04;
    group.add(halo);
  }

  // Articulated stepping shoes right at ground level for true alternating walking strides (no hopping!)
  const leftFoot = makeCartoonShoe();
  leftFoot.position.set(-0.2, 0.11, 0);
  group.add(leftFoot);

  const rightFoot = makeCartoonShoe();
  rightFoot.position.set(0.2, 0.11, 0);
  group.add(rightFoot);

  // Body pivot anchored at the ground so walking waddle rolls naturally from the feet up
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.08, 0);
  group.add(bodyPivot);

  const maxWorld = 1.92 * scaleMult;
  const spriteMat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    color: '#ffffff',
  });

  const spriteMesh = new THREE.Mesh(planeGeo, spriteMat);
  spriteMesh.scale.set(maxWorld * 0.62, maxWorld, 1);
  spriteMesh.rotation.x = -0.44;
  spriteMesh.position.set(0, maxWorld * 0.48, 0);
  bodyPivot.add(spriteMesh);

  const handle: PassengerVisualHandle = {
    group,
    bodyPivot,
    spriteMesh,
    leftFoot,
    rightFoot,
    halo,
    baseY: maxWorld * 0.48,
    baseWidth: maxWorld * 0.62,
    facingDir: 1,
  };

  const applyAspect = (iw: number, ih: number) => {
    if (!iw || !ih) return;
    if (iw >= ih) {
      const h = maxWorld * (ih / iw);
      handle.baseWidth = maxWorld;
      spriteMesh.scale.set(handle.baseWidth * handle.facingDir, h, 1);
      handle.baseY = h * 0.48;
      spriteMesh.position.y = handle.baseY;
    } else {
      const w = maxWorld * (iw / ih);
      handle.baseWidth = w;
      spriteMesh.scale.set(handle.baseWidth * handle.facingDir, maxWorld, 1);
      handle.baseY = maxWorld * 0.48;
      spriteMesh.position.y = handle.baseY;
    }
  };

  spriteMat.map = getPngTexture(spriteUrl, applyAspect);
  spriteMat.needsUpdate = true;

  return handle;
}

/** Uniformed Airport Gate Agent sitting behind a boarding counter with an animated scanner beam! */
export function buildGateAgentStandee(agentIndex: number, xDir: -1 | 1): GateAgentVisualHandle {
  const group = new THREE.Group();
  const maxWorld = 1.54;
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
  });
  const spriteMesh = new THREE.Mesh(planeGeo, mat);
  spriteMesh.scale.set(maxWorld * 0.85, maxWorld, 1);
  spriteMesh.rotation.x = -0.46;
  spriteMesh.position.y = maxWorld * 0.46;
  group.add(spriteMesh);

  const handle: GateAgentVisualHandle = {
    group,
    spriteMesh,
    scannerBeam: new THREE.Mesh(),
    baseY: maxWorld * 0.46,
  };

  // Glowing green scan cone that flashes toward the passenger when checking their boarding pass!
  const beamGeo = new THREE.ConeGeometry(0.42, 0.95, 16, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#4ade80',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scannerBeam = new THREE.Mesh(beamGeo, beamMat);
  scannerBeam.rotation.z = xDir > 0 ? -Math.PI / 2.2 : Math.PI / 2.2;
  scannerBeam.position.set(-xDir * 0.62, 0.58, 0.45);
  group.add(scannerBeam);
  handle.scannerBeam = scannerBeam;

  const applyAspect = (iw: number, ih: number) => {
    if (!iw || !ih) return;
    if (iw >= ih) {
      const h = maxWorld * (ih / iw);
      spriteMesh.scale.set(maxWorld, h, 1);
      handle.baseY = h * 0.46;
      spriteMesh.position.y = handle.baseY;
    } else {
      const w = maxWorld * (iw / ih);
      spriteMesh.scale.set(w, maxWorld, 1);
      handle.baseY = maxWorld * 0.46;
      spriteMesh.position.y = handle.baseY;
    }
  };

  const key = agentIndex % 2 === 0 ? 'staff/agent0' : 'staff/agent1';
  mat.map = getPngTexture(key, applyAspect);
  mat.needsUpdate = true;
  return handle;
}

export function buildAirportProp(propId: string, maxWorld: number): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(maxWorld * 0.56, maxWorld * 0.32, 1);
  shadow.position.y = 0.025;
  group.add(shadow);

  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(planeGeo, mat);
  mesh.scale.set(maxWorld, maxWorld, 1);
  mesh.rotation.x = -0.48;
  mesh.position.y = maxWorld * 0.42;
  group.add(mesh);

  const applyAspect = (iw: number, ih: number) => {
    if (!iw || !ih) return;
    if (iw >= ih) {
      const h = maxWorld * (ih / iw);
      mesh.scale.set(maxWorld, h, 1);
      mesh.position.y = h * 0.42;
      shadow.scale.set(maxWorld * 0.62, maxWorld * 0.3, 1);
    } else {
      const w = maxWorld * (iw / ih);
      mesh.scale.set(w, maxWorld, 1);
      mesh.position.y = maxWorld * 0.42;
      shadow.scale.set(w * 0.68, w * 0.34, 1);
    }
  };

  mat.map = getPngTexture(`props/${propId}`, applyAspect);
  mat.needsUpdate = true;
  return group;
}

export function buildAirplaneProp(maxWorld = 3.1): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(planeGeo, mat);
  mesh.scale.set(maxWorld, maxWorld * 0.55, 1);
  mesh.rotation.x = -0.42;
  mesh.position.y = maxWorld * 0.36;
  group.add(mesh);

  const applyAspect = (iw: number, ih: number) => {
    if (!iw || !ih) return;
    const h = maxWorld * (ih / iw);
    mesh.scale.set(maxWorld, h, 1);
    mesh.position.y = h * 0.45;
  };
  mat.map = getPngTexture('fx/plane0', applyAspect);
  mat.needsUpdate = true;
  return group;
}
