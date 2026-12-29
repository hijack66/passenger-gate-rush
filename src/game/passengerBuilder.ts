import * as THREE from 'three';
import { resolveSpriteUrl } from './spriteAssets';
import type { PassengerKind } from './types';

export interface PassengerVisualHandle {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  spriteMesh: THREE.Mesh;
  halo?: THREE.Mesh;
  baseY: number;
  baseWidth: number;
  facingDir: 1 | -1;
  setFrame: (frameIndex: number) => void;
}


const imageCache = new Map<string, HTMLImageElement>();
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

function loadCachedImage(rawUrl: string, onLoad: (img: HTMLImageElement) => void): void {
  const url = resolveSpriteUrl(rawUrl);
  const existing = imageCache.get(url);
  if (existing) {
    if (existing.complete && existing.naturalWidth > 0) {
      onLoad(existing);
    } else {
      existing.addEventListener('load', () => onLoad(existing), { once: true });
    }
    return;
  }
  const img = new Image();
  img.addEventListener('load', () => onLoad(img), { once: true });
  img.src = url;
  imageCache.set(url, img);
}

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

  loadCachedImage(rawUrl, (img) => {
    tex.image = img;
    tex.needsUpdate = true;
    if (img.naturalWidth > 0) {
      aspectCache.set(url, { w: img.naturalWidth, h: img.naturalHeight });
      if (onDims) onDims(img.naturalWidth, img.naturalHeight);
    }
  });
  textureCache.set(url, tex);
  return tex;
}

const HALO_COLORS: Partial<Record<PassengerKind, string>> = {
  vip: '#ffcf2e',
  lost: '#a855f7',
  crew: '#475569',
  crew_flight: '#2563eb',
};

/**
 * Builds a 2.5D cartoon passenger standee backed by a true 4-frame horizontal walk-cycle strip!
 * Each passenger instance gets its own lightweight UV-offset texture so every traveler walks independently.
 */
export function buildPassengerStandee(
  stripKey: string,
  kind: PassengerKind,
  scaleMult = 1.0,
): PassengerVisualHandle {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.84, 0.58, 1);
  shadow.position.y = 0.025;
  group.add(shadow);

  let halo: THREE.Mesh | undefined;
  const haloColor = HALO_COLORS[kind];
  if (haloColor) {
    halo = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.62, 28),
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

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.04, 0);
  group.add(bodyPivot);

  // Per-passenger UV-windowed texture (4 frames horizontally: each frame is 220x260)
  const frameCount = 4;
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1 / frameCount, 1);
  tex.offset.set(1 / frameCount, 0); // start on clean standing/passing frame

  loadCachedImage(stripKey, (img) => {
    tex.image = img;
    tex.needsUpdate = true;
  });

  const maxH = 1.58 * scaleMult;
  const frameW = maxH * (220 / 260); // exact frame cell aspect ratio!
  const spriteMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    color: '#ffffff',
  });

  const spriteMesh = new THREE.Mesh(planeGeo, spriteMat);
  spriteMesh.scale.set(frameW, maxH, 1);
  spriteMesh.rotation.x = -0.44;
  spriteMesh.position.set(0, maxH * 0.48, 0);
  bodyPivot.add(spriteMesh);

  let currentFrame = 1;
  const setFrame = (frameIndex: number) => {
    const f = ((frameIndex % frameCount) + frameCount) % frameCount;
    if (f === currentFrame) return;
    currentFrame = f;
    tex.offset.x = f / frameCount;
  };

  return {
    group,
    bodyPivot,
    spriteMesh,
    halo,
    baseY: maxH * 0.48,
    baseWidth: frameW,
    facingDir: 1,
    setFrame,
  };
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
