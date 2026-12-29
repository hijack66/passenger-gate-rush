import * as THREE from 'three';
import type { PassengerKind } from './types';

export interface PassengerVisualHandle {
  group: THREE.Group;
  spriteMesh: THREE.Mesh;
  halo?: THREE.Mesh;
  beacon?: THREE.Mesh;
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

export function getPngTexture(url: string, onDims?: (w: number, h: number) => void): THREE.Texture {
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
  sleepy: '#818cf8',
  lost: '#a855f7',
  family: '#14b885',
  security: '#ef2c56',
  assist: '#38bdf8',
  runner: '#ff7a29',
  crew: '#475569',
};

export function buildPassengerStandee(
  spriteUrl: string,
  kind: PassengerKind,
  scaleMult = 1.0,
): PassengerVisualHandle {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.0, 0.68, 1);
  shadow.position.y = 0.03;
  group.add(shadow);

  let halo: THREE.Mesh | undefined;
  const haloColor = HALO_COLORS[kind];
  if (haloColor) {
    halo = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.74, 28),
      new THREE.MeshBasicMaterial({
        color: haloColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.05;
    group.add(halo);
  }

  const maxWorld = 1.62 * scaleMult;
  const spriteMat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    color: kind === 'security' ? '#ffe0e8' : '#ffffff',
  });

  const spriteMesh = new THREE.Mesh(planeGeo, spriteMat);
  spriteMesh.scale.set(maxWorld * 0.62, maxWorld, 1);
  spriteMesh.rotation.x = -0.52;
  spriteMesh.position.set(0, maxWorld * 0.45, 0);
  group.add(spriteMesh);

  const handle: PassengerVisualHandle = {
    group,
    spriteMesh,
    halo,
    baseY: maxWorld * 0.45,
  };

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

  spriteMat.map = getPngTexture(spriteUrl, applyAspect);
  spriteMat.needsUpdate = true;

  if (kind === 'security') {
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      new THREE.MeshStandardMaterial({
        color: '#ff2e55',
        emissive: '#ff1e42',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );
    beacon.position.set(0, maxWorld * 0.96, 0.1);
    group.add(beacon);
    handle.beacon = beacon;
  }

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
  mesh.rotation.x = -0.56;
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

  mat.map = getPngTexture(`./props/${propId}.png`, applyAspect);
  mat.needsUpdate = true;
  return group;
}

export function buildAirplaneProp(topDown = false, maxWorld = 2.6): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(planeGeo, mat);
  mesh.scale.set(maxWorld, maxWorld * 0.55, 1);
  if (topDown) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.14;
  } else {
    mesh.rotation.x = -0.45;
    mesh.position.y = maxWorld * 0.35;
  }
  group.add(mesh);

  const applyAspect = (iw: number, ih: number) => {
    if (!iw || !ih) return;
    const h = maxWorld * (ih / iw);
    mesh.scale.set(maxWorld, h, 1);
    if (!topDown) mesh.position.y = h * 0.45;
  };
  mat.map = getPngTexture(topDown ? './fx/plane1.png' : './fx/plane0.png', applyAspect);
  mat.needsUpdate = true;
  return group;
}
