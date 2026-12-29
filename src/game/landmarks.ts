import * as THREE from 'three';
import type { LandmarkKind } from './types';

const INK_COLOR = '#1b1f3e';

let sharedToonMap: THREE.DataTexture | null = null;
function getToonGradientMap(): THREE.DataTexture {
  if (sharedToonMap) return sharedToonMap;
  // Smooth 4-band cel shading matching the crisp illustrated sprites & props
  const data = new Uint8Array([
    138, 138, 152, 255, // cool shadow band
    188, 190, 204, 255, // soft midtone
    230, 232, 240, 255, // crisp lit band
    255, 255, 255, 255, // bright rim highlight
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonMap = tex;
  return tex;
}

const sharedEdgeMat = new THREE.LineBasicMaterial({
  color: INK_COLOR,
  transparent: true,
  opacity: 0.92,
});

const sharedOutlineBackMat = new THREE.MeshBasicMaterial({
  color: INK_COLOR,
  side: THREE.BackSide,
});

function toyMat(color: string, _roughness = 0.5): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
  });
}

function addShadows(obj: THREE.Object3D): void {
  const meshes: THREE.Mesh[] = [];
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      meshes.push(child as THREE.Mesh);
    }
  });
  // Add cohesive dark-navy cartoon ink outlines to match props & luggage sprites
  for (const m of meshes) {
    if (m.userData.__outlined) continue;
    m.userData.__outlined = true;
    const geoType = m.geometry.type;
    if (geoType === 'BoxGeometry' || geoType === 'OctahedronGeometry') {
      const edges = new THREE.EdgesGeometry(m.geometry, 28);
      const line = new THREE.LineSegments(edges, sharedEdgeMat);
      line.renderOrder = 1;
      m.add(line);
    } else if (
      geoType === 'CylinderGeometry' ||
      geoType === 'ConeGeometry' ||
      geoType === 'SphereGeometry' ||
      geoType === 'TorusGeometry'
    ) {
      const hull = new THREE.Mesh(m.geometry, sharedOutlineBackMat);
      hull.scale.setScalar(1.06);
      hull.castShadow = false;
      hull.receiveShadow = false;
      hull.userData.__outlined = true;
      m.add(hull);
    }
  }
}

export function buildLandmark(kind: LandmarkKind, trimColor: string): THREE.Group {
  const g = new THREE.Group();
  const baseMat = toyMat('#ebe4d3', 0.65);
  const creamMat = toyMat('#faf7f0', 0.4);
  const trimMat = toyMat(trimColor, 0.38);
  const darkMat = toyMat('#243041', 0.45);
  const goldMat = toyMat('#ffd046', 0.3);

  // Subtle plinth pad
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 2.0), baseMat);
  plinth.position.y = 0.1;
  g.add(plinth);

  switch (kind) {
    case 'azadi': {
      // Iran — Azadi Tower
      const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.6), creamMat);
      leftLeg.position.set(-0.68, 1.1, 0);
      leftLeg.rotation.z = -0.22;
      g.add(leftLeg);

      const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.6), creamMat);
      rightLeg.position.set(0.68, 1.1, 0);
      rightLeg.rotation.z = 0.22;
      g.add(rightLeg);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.65), creamMat);
      crown.position.set(0, 2.3, 0);
      g.add(crown);

      const arch = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.95, 4), trimMat);
      arch.position.set(0, 1.18, 0.28);
      arch.rotation.y = Math.PI / 4;
      g.add(arch);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.62), trimMat);
      cap.position.set(0, 2.82, 0);
      g.add(cap);

      for (let i = -2; i <= 2; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), darkMat);
        slot.position.set(i * 0.16, 2.25, 0.34);
        g.add(slot);
      }
      break;
    }

    case 'burj': {
      // UAE — Burj Khalifa
      const tiers = [
        { r: 0.72, h: 0.9, y: 0.65 },
        { r: 0.56, h: 0.9, y: 1.45 },
        { r: 0.42, h: 0.9, y: 2.2 },
        { r: 0.28, h: 0.85, y: 2.95 },
        { r: 0.14, h: 0.8, y: 3.6 },
      ];
      tiers.forEach((t, idx) => {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(t.r * 0.78, t.r, t.h, 6),
          idx % 2 === 0 ? creamMat : trimMat,
        );
        m.position.y = t.y;
        g.add(m);
      });
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.07, 1.0, 6), goldMat);
      spire.position.y = 4.35;
      g.add(spire);
      break;
    }

    case 'galata': {
      // Turkey — Galata Tower
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 2.1, 14), creamMat);
      body.position.y = 1.25;
      g.add(body);
      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.62, 0.25, 14), trimMat);
      balcony.position.y = 2.25;
      g.add(balcony);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.25, 14), darkMat);
      roof.position.y = 2.98;
      g.add(roof);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), goldMat);
      finial.position.y = 3.66;
      g.add(finial);
      break;
    }

    case 'pearl': {
      // Qatar — Doha Pearl Monument (open oyster holding gleaming pearl!)
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.2, 18), toyMat('#24b8cf', 0.25));
      pool.position.y = 0.25;
      g.add(pool);
      const shellL = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10, 0, Math.PI), creamMat);
      shellL.rotation.set(0.3, -0.3, -0.55);
      shellL.position.set(-0.36, 1.05, 0);
      g.add(shellL);
      const shellR = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10, 0, Math.PI), creamMat);
      shellR.rotation.set(0.3, 0.3, Math.PI + 0.55);
      shellR.position.set(0.36, 1.05, 0);
      g.add(shellR);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), toyMat('#fffdf8', 0.12));
      pearl.position.set(0, 1.05, 0.05);
      g.add(pearl);
      break;
    }

    case 'kingdom': {
      // Saudi Arabia — Kingdom Centre (iconic bottle-opener arch skyscraper!)
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.75, 0.58), creamMat);
      tower.position.y = 1.55;
      g.add(tower);
      const leftHorn = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.56), trimMat);
      leftHorn.position.set(-0.43, 3.25, 0);
      leftHorn.rotation.z = -0.1;
      g.add(leftHorn);
      const rightHorn = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.56), trimMat);
      rightHorn.position.set(0.43, 3.25, 0);
      rightHorn.rotation.z = 0.1;
      g.add(rightHorn);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.34), goldMat);
      bridge.position.set(0, 3.45, 0);
      g.add(bridge);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.9, 0.62), toyMat('#38bdf8', 0.25));
      glass.position.set(0, 1.5, 0);
      g.add(glass);
      break;
    }

    case 'petra': {
      // Jordan — Petra Treasury carved rose-rock facade
      const rose = toyMat('#e07a5f', 0.58);
      const roseDark = toyMat('#b85239', 0.62);
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.5, 0.72), rose);
      cliff.position.y = 1.45;
      g.add(cliff);
      for (let i = -2; i <= 2; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.35, 8), creamMat);
        col.position.set(i * 0.34, 0.9, 0.38);
        g.add(col);
      }
      const ped = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.45, 4), roseDark);
      ped.rotation.y = Math.PI / 4;
      ped.position.set(0, 1.85, 0.34);
      g.add(ped);
      const urn = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), goldMat);
      urn.position.set(0, 2.48, 0.34);
      g.add(urn);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.18), darkMat);
      door.position.set(0, 0.58, 0.38);
      g.add(door);
      break;
    }

    case 'pyramid': {
      // Egypt — Great Pyramids of Giza
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1, 4), toyMat('#f2c14e', 0.55));
      pyr.position.set(-0.22, 1.25, 0);
      pyr.rotation.y = Math.PI / 4;
      g.add(pyr);

      const pyr2 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.25, 4), toyMat('#e3a73b', 0.58));
      pyr2.position.set(0.68, 0.82, 0.25);
      pyr2.rotation.y = Math.PI / 4;
      g.add(pyr2);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4), goldMat);
      cap.position.set(-0.22, 2.08, 0);
      cap.rotation.y = Math.PI / 4;
      g.add(cap);
      break;
    }

    case 'hassan': {
      // Morocco — Hassan II Mosque minaret
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.15), creamMat);
      hall.position.set(-0.2, 0.65, 0);
      g.add(hall);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 1.22), toyMat('#14b885', 0.4));
      roof.position.set(-0.2, 1.18, 0);
      g.add(roof);
      const minaret = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.85, 0.68), creamMat);
      minaret.position.set(0.42, 1.62, 0);
      g.add(minaret);
      const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.6, 4), toyMat('#14b885', 0.35));
      topCap.rotation.y = Math.PI / 4;
      topCap.position.set(0.42, 3.3, 0);
      g.add(topCap);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
      orb.position.set(0.42, 3.68, 0);
      g.add(orb);
      break;
    }

    case 'kilimanjaro': {
      // Kenya — Snow-capped peak & iconic savanna acacia tree
      const mountain = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.15, 7), toyMat('#54738e', 0.68));
      mountain.position.set(-0.18, 1.25, -0.05);
      g.add(mountain);
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.92, 7), creamMat);
      snowCap.position.set(-0.18, 1.9, -0.05);
      g.add(snowCap);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 6), toyMat('#7c4d2e', 0.7));
      trunk.position.set(0.76, 0.6, 0.38);
      g.add(trunk);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 0.22, 10), toyMat('#4ca846', 0.55));
      canopy.position.set(0.76, 1.12, 0.38);
      g.add(canopy);
      break;
    }

    case 'tablemountain': {
      // South Africa — Iconic flat-topped Table Mountain
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.32, 1.55, 7), toyMat('#4f7b8f', 0.65));
      cliff.scale.set(1.2, 1, 0.78);
      cliff.position.y = 0.96;
      g.add(cliff);
      const plateau = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 1.02), toyMat('#47b863', 0.55));
      plateau.position.y = 1.78;
      g.add(plateau);
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), creamMat);
      cloud.scale.set(1.8, 0.55, 1);
      cloud.position.set(0.25, 1.98, 0.08);
      g.add(cloud);
      break;
    }

    case 'zuma': {
      // Nigeria — Zuma Rock monolith / iconic curved silhouette
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.06, 2.05, 9), toyMat('#8c6244', 0.7));
      rock.scale.set(1.15, 1, 0.85);
      rock.position.y = 1.22;
      g.add(rock);
      const crest = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), toyMat('#a47654', 0.65));
      crest.scale.set(1.12, 0.55, 0.82);
      crest.position.y = 2.22;
      g.add(crest);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), toyMat('#30b566', 0.55));
      bush.position.set(-0.78, 0.45, 0.42);
      g.add(bush);
      const bush2 = bush.clone();
      bush2.position.set(0.78, 0.42, 0.35);
      g.add(bush2);
      break;
    }

    case 'obelisk': {
      // Ethiopia — Obelisk of Axum carved stele
      const stele = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.95, 0.42), toyMat('#d6c6aa', 0.58));
      stele.position.y = 1.66;
      g.add(stele);
      const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.42, 12), toyMat('#d6c6aa', 0.58));
      archTop.rotation.x = Math.PI / 2;
      archTop.position.y = 3.12;
      g.add(archTop);
      for (let i = 0; i < 4; i++) {
        const carve = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.46), toyMat('#9c8665', 0.6));
        carve.position.set(0, 0.82 + i * 0.62, 0);
        g.add(carve);
      }
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.72), trimMat);
      trim.position.y = 0.3;
      g.add(trim);
      break;
    }

    case 'eiffel': {
      // France — Eiffel Tower
      const iron = toyMat('#d95a6f', 0.42);
      const base = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.5, 4), iron);
      base.position.y = 0.95;
      base.rotation.y = Math.PI / 4;
      g.add(base);
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 1.0), creamMat);
      deck1.position.y = 1.45;
      g.add(deck1);
      const mid = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 4), iron);
      mid.position.y = 2.1;
      mid.rotation.y = Math.PI / 4;
      g.add(mid);
      const deck2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.52), creamMat);
      deck2.position.y = 2.55;
      g.add(deck2);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.25, 4), goldMat);
      top.position.y = 3.22;
      top.rotation.y = Math.PI / 4;
      g.add(top);
      break;
    }

    case 'bigben': {
      // UK — Big Ben
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.4, 0.92), toyMat('#e8d4b0', 0.5));
      tower.position.y = 1.4;
      g.add(tower);
      const clockBox = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.72, 1.04), creamMat);
      clockBox.position.y = 2.6;
      g.add(clockBox);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16), goldMat);
      face.rotation.x = Math.PI / 2;
      face.position.set(0, 2.6, 0.54);
      g.add(face);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.15, 4), darkMat);
      roof.position.y = 3.5;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      break;
    }

    case 'colosseum': {
      // Italy — Roman Colosseum
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 1.25, 18), toyMat('#e8d2b0', 0.55));
      wall.position.y = 0.82;
      g.add(wall);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.02, 0.2, 18), creamMat);
      rim.position.y = 1.46;
      g.add(rim);
      const inside = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.32, 16), darkMat);
      inside.position.y = 0.86;
      g.add(inside);
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const arch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.14), darkMat);
        arch.position.set(Math.sin(ang) * 1.04, 0.72, Math.cos(ang) * 1.04);
        arch.rotation.y = ang;
        g.add(arch);
        const arch2 = arch.clone();
        arch2.position.y = 1.15;
        g.add(arch2);
      }
      break;
    }

    case 'sagrada': {
      // Spain — Sagrada Família sculpted spires
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 1.05), toyMat('#edd3ae', 0.55));
      base.position.y = 0.82;
      g.add(base);
      [-0.62, -0.22, 0.22, 0.62].forEach((x, idx) => {
        const h = idx === 1 || idx === 2 ? 1.85 : 1.4;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.19, h, 8), creamMat);
        spire.position.set(x, 1.42 + h / 2, 0);
        g.add(spire);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), idx % 2 === 0 ? trimMat : goldMat);
        cap.position.set(x, 1.44 + h, 0);
        g.add(cap);
      });
      break;
    }

    case 'windmill': {
      // Netherlands — Classic Dutch Windmill
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.82, 2.0, 8), toyMat('#d96846', 0.52));
      body.position.y = 1.2;
      g.add(body);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.55, 8), darkMat);
      cap.position.y = 2.45;
      g.add(cap);
      const hub = new THREE.Group();
      hub.position.set(0, 2.05, 0.56);
      hub.rotation.z = 0.4;
      for (let b = 0; b < 4; b++) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.75, 0.08), creamMat);
        arm.rotation.z = (b * Math.PI) / 2;
        hub.add(arm);
        const vane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.04), trimMat);
        vane.rotation.z = (b * Math.PI) / 2;
        hub.add(vane);
      }
      g.add(hub);
      break;
    }

    case 'hallgrim': {
      // Iceland — Hallgrímskirkja
      for (let i = -3; i <= 3; i++) {
        const h = 2.7 - Math.abs(i) * 0.45;
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, h, 0.58),
          Math.abs(i) === 0 ? trimMat : creamMat,
        );
        col.position.set(i * 0.27, h / 2 + 0.2, 0);
        g.add(col);
      }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 4), creamMat);
      spire.position.set(0, 3.3, 0);
      spire.rotation.y = Math.PI / 4;
      g.add(spire);
      break;
    }

    case 'empire': {
      // USA — Empire State Building
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 0.95), toyMat('#cbd5e1', 0.42));
      base.position.y = 0.7;
      g.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.9, 0.72), creamMat);
      body.position.y = 2.0;
      g.add(body);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.55, 8), trimMat);
      top.position.y = 3.15;
      g.add(top);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 6), goldMat);
      ant.position.y = 3.8;
      g.add(ant);
      break;
    }

    case 'cntower': {
      // Canada — CN Tower
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 2.7, 10), creamMat);
      shaft.position.y = 1.55;
      g.add(shaft);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 0.34, 14), trimMat);
      pod.position.y = 2.58;
      g.add(pod);
      const topPod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), creamMat);
      topPod.position.y = 2.95;
      g.add(topPod);
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.15, 8), creamMat);
      needle.position.y = 3.55;
      g.add(needle);
      break;
    }

    case 'chichen': {
      // Mexico — Chichen Itzá stepped El Castillo pyramid
      const stone = toyMat('#d9c29c', 0.62);
      [
        { w: 2.0, h: 0.45, y: 0.42 },
        { w: 1.58, h: 0.45, y: 0.87 },
        { w: 1.18, h: 0.45, y: 1.32 },
        { w: 0.82, h: 0.42, y: 1.74 },
      ].forEach((t) => {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w * 0.86), stone);
        tier.position.y = t.y;
        g.add(tier);
      });
      const stairs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.85, 0.28), trimMat);
      stairs.position.set(0, 1.0, 0.72);
      stairs.rotation.x = -0.35;
      g.add(stairs);
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.5), creamMat);
      temple.position.y = 2.18;
      g.add(temple);
      break;
    }

    case 'machupicchu': {
      // Peru — Machu Picchu terraced green Andes peaks
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.25, 6), toyMat('#30a85b', 0.62));
      peak.position.set(0.42, 1.3, -0.15);
      g.add(peak);
      const peak2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 6), toyMat('#49c470', 0.58));
      peak2.position.set(-0.55, 0.94, 0.1);
      g.add(peak2);
      for (let i = 0; i < 3; i++) {
        const terrace = new THREE.Mesh(
          new THREE.BoxGeometry(1.4 - i * 0.28, 0.2, 0.75),
          toyMat('#c9bfa7', 0.65),
        );
        terrace.position.set(-0.22, 0.34 + i * 0.24, 0.42 - i * 0.1);
        g.add(terrace);
      }
      break;
    }

    case 'sugarloaf': {
      // Brazil — Christ the Redeemer on Corcovado
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), toyMat('#3aa856', 0.65));
      hill.scale.set(1.0, 1.25, 0.85);
      hill.position.y = 0.7;
      g.add(hill);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.15, 8), creamMat);
      body.position.y = 2.45;
      g.add(body);
      const arms = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.16), creamMat);
      arms.position.y = 2.82;
      g.add(arms);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), goldMat);
      head.position.y = 3.12;
      g.add(head);
      break;
    }

    case 'obelisco': {
      // Argentina — Obelisco de Buenos Aires
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, 1.25), trimMat);
      base.position.y = 0.42;
      g.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 3.05, 4), creamMat);
      shaft.rotation.y = Math.PI / 4;
      shaft.position.y = 2.15;
      g.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 4), creamMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 3.92;
      g.add(tip);
      break;
    }

    case 'marina': {
      // Singapore — Marina Bay Sands
      [-0.7, 0, 0.7].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.25, 0.56), creamMat);
        leg.position.set(x, 1.32, 0);
        g.add(leg);
      });
      const boat = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.82), trimMat);
      boat.position.set(0, 2.58, 0);
      g.add(boat);
      const pool = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.45), toyMat('#38bdf8', 0.2));
      pool.position.set(0, 2.77, 0);
      g.add(pool);
      break;
    }

    case 'watarun': {
      // Thailand — Wat Arun golden-and-cream ornate prang spire
      [
        { r: 0.92, h: 0.65, y: 0.52, m: creamMat },
        { r: 0.72, h: 0.65, y: 1.15, m: goldMat },
        { r: 0.52, h: 0.75, y: 1.82, m: creamMat },
        { r: 0.34, h: 0.78, y: 2.52, m: goldMat },
      ].forEach((t) => {
        const sec = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 0.72, t.r, t.h, 8), t.m);
        sec.position.y = t.y;
        g.add(sec);
      });
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 8), goldMat);
      spire.position.y = 3.35;
      g.add(spire);
      break;
    }

    case 'nseoul': {
      // South Korea — N Seoul Tower on green Namsan hill
      const hill = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), toyMat('#3cb869', 0.6));
      hill.scale.set(1.2, 0.65, 1.0);
      hill.position.y = 0.5;
      g.add(hill);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.1, 10), creamMat);
      pole.position.y = 1.9;
      g.add(pole);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.4, 12), trimMat);
      deck.position.y = 2.75;
      g.add(deck);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 6), creamMat);
      ant.position.y = 3.38;
      g.add(ant);
      break;
    }

    case 'tokyotower': {
      // Japan — Tokyo Tower
      const base = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.1, 4), toyMat('#ff3b5c', 0.38));
      base.position.y = 1.25;
      base.rotation.y = Math.PI / 4;
      g.add(base);
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.82), creamMat);
      band1.position.y = 1.65;
      g.add(band1);
      const upper = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.5, 4), toyMat('#ff3b5c', 0.38));
      upper.position.y = 2.65;
      upper.rotation.y = Math.PI / 4;
      g.add(upper);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 0.9, 6), creamMat);
      ant.position.y = 3.7;
      g.add(ant);
      break;
    }

    case 'opera': {
      // Australia — Sydney Opera House
      const shellConfigs = [
        { x: -0.58, s: 0.95, ry: 0.2 },
        { x: 0.0, s: 1.25, ry: 0.1 },
        { x: 0.62, s: 0.82, ry: -0.15 },
      ];
      shellConfigs.forEach((sc) => {
        const shell = new THREE.Mesh(
          new THREE.ConeGeometry(0.55 * sc.s, 1.45 * sc.s, 6),
          creamMat,
        );
        shell.position.set(sc.x, 0.75 * sc.s, 0);
        shell.rotation.z = -0.3;
        shell.rotation.y = sc.ry;
        g.add(shell);
      });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.5), trimMat);
      strip.position.y = 0.22;
      g.add(strip);
      break;
    }

    case 'skytower': {
      // New Zealand — Auckland Sky Tower
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.0, 8), creamMat);
      base.position.y = 0.7;
      g.add(base);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.0, 10), creamMat);
      stem.position.y = 1.95;
      g.add(stem);
      const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.34, 14), trimMat);
      deck1.position.y = 2.65;
      g.add(deck1);
      const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.26, 14), goldMat);
      deck2.position.y = 3.0;
      g.add(deck2);
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.05, 6), creamMat);
      needle.position.y = 3.6;
      g.add(needle);
      break;
    }
  }

  addShadows(g);
  return g;
}
