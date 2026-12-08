import * as THREE from 'three';
import { rng } from './textures.js';
import { addSway } from './vegetation.js';
import { WORLD } from './config.js';
import { SUN_DIR } from './fog.js';
import { crookedTrunk, hash } from './wood.js';

// Vzdálená a okrajová džungle: chomáče listí z karet s průhledností.
// Každý chomáč stojí na zemi, sedí na kmeni nebo na ochozu – nic nevisí ve vzduchu.

function clumpTexture(frond) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d'), r = rng(frond ? 5 : 3);
  const leaf = (x, y, len, wid, a, l) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = `hsl(${70 + r() * 40}, ${45 + r() * 25}%, ${l}%)`;
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.45, -wid, len, 0);
    c.quadraticCurveTo(len * 0.45, wid, 0, 0);
    c.fill();
    c.strokeStyle = 'rgba(210,230,140,0.25)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.9, 0); c.stroke();
    c.restore();
  };
  if (frond) {
    // trs kapradí vyrůstající ze spodního středu
    for (let f = 0; f < 11; f++) {
      const a = -Math.PI / 2 + (f / 10 - 0.5) * 2.5 + (r() - 0.5) * 0.2;
      const len = 105 + r() * 90;
      for (let i = 1; i < 13; i++) {
        const t = i / 13;
        const x = 128 + Math.cos(a) * len * t * 0.8, y = 254 + Math.sin(a) * len * t + t * t * 55 * Math.abs(Math.cos(a));
        for (const s of [-1, 1]) leaf(x, y, 28 * (1 - t) + 9, 6, a + s * 1.15, 16 + t * 22 + r() * 8);
      }
    }
  } else {
    // koruna z několika kulatých trsů: hrbolatý obrys místo paprsků jako u palmy
    const puffs = [[128, 128, 62], [78, 142, 46], [180, 140, 46], [102, 86, 44], [160, 90, 42], [128, 170, 44]];
    for (const [px, py, pr] of puffs) {
      for (let i = 0; i < pr * 3.2; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * pr * 0.85;
        const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d;
        // spodek každého trsu tmavší, vršek světlejší
        const l = 13 + (1 - y / 256) * 20 + Math.max(0, (py - y) / pr) * 15 + r() * 8;
        leaf(x, y, 12 + r() * 13, 5 + r() * 4, r() * 6.283, l);
      }
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// tři zkřížené karty, výška 1, pata v počátku
function crossGeometry() {
  const pos = [], uv = [], col = [], idx = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5;
    const o = pos.length / 3;
    pos.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    col.push(0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 1.15, 1.15, 1.15, 1.15, 1.15, 1.15);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function mountains(scene) {
  const r = rng(31);
  for (const [radius, height, color] of [[70, 9, 0x2a2616], [82, 17, 0x4a3022], [92, 24, 0x6b3a28]]) {
    const n = 160, pos = [], idx = [];
    const phase = [r() * 6, r() * 6, r() * 6];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      let h = height * (0.55 + 0.25 * Math.sin(a * 5 + phase[0]) + 0.14 * Math.sin(a * 13 + phase[1]) + 0.06 * Math.sin(a * 37 + phase[2]));
      // průrva v místě slunce
      const sun = Math.atan2(SUN_DIR.z, SUN_DIR.x);
      const d = Math.atan2(Math.sin(a - sun), Math.cos(a - sun));
      h *= 1 - 0.6 * Math.exp(-d * d * 14);
      pos.push(Math.cos(a) * radius, -2, Math.sin(a) * radius - 14, Math.cos(a) * radius, h, Math.sin(a) * radius - 14);
    }
    for (let i = 0; i < n; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false })));
  }
}

export function buildJungle(scene, trunkMat, colliders, ledges) {
  const r = rng(57);
  const clumps = [], fronds = [], trunks = [];
  const put = (list, x, y, z, w, h, light = 1) => {
    // teplejší odstín na straně přivrácené ke slunci
    const warm = r() * 0.35;
    const l = light * (0.4 + r() * 0.4);
    list.push({ x, y, z, w, h, yaw: r() * 6.283, color: new THREE.Color((0.7 + warm) * l, (0.65 + r() * 0.3) * l, 0.55 * l) });
  };
  const outside = (x, z, m) => x < WORLD.minX - m || x > WORLD.maxX + m || z < WORLD.minZ - m || z > WORLD.maxZ + m;
  const tree = (x, z, h) => {
    trunks.push({ x, z, h, w: 0.12 + h * 0.014 });
    const crown = 2.0 + h * 0.26;
    // popínavé listí po kmeni a podrost u paty
    put(clumps, x, h * (0.3 + r() * 0.3), z, 1.0 + r(), 1.6 + r() * 1.5, 0.7);
    put(r() < 0.5 ? fronds : clumps, x + r() - 0.5, -0.2, z + r() - 0.5, 2.2 + r(), 1.4 + r(), 0.7);
    // spodní větve: zkrátí viditelný holý kmen
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r() * 1.5, s = crown * (0.5 + r() * 0.25);
      put(clumps, x + Math.cos(a) * s * 0.3, h * (0.42 + i * 0.12) - s * 0.35, z + Math.sin(a) * s * 0.3, s, s * 0.75, 0.65);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 1.05 + r(), d = i === 0 ? 0 : crown * (0.35 + r() * 0.3);
      const s = crown * (0.85 + r() * 0.5);
      put(clumps, x + Math.cos(a) * d, h - s * 0.5 + (i === 0 ? 0.6 : r() * 2.4 - 1.7), z + Math.sin(a) * d, s, s * 0.8, 0.8 + r() * 0.3);
    }
  };

  // okraj hratelné plochy: hustý podrost a stromy
  for (let i = 0; i < 1100; i++) {
    const x = WORLD.minX - 9 + r() * (WORLD.maxX - WORLD.minX + 18);
    const z = WORLD.minZ - 9 + r() * (WORLD.maxZ - WORLD.minZ + 18);
    if (!outside(x, z, 0.5)) continue;
    const s = 1.1 + r() * 2.0;
    put(r() < 0.5 ? fronds : clumps, x, -0.15, z, s * 1.3, s, 0.75);
  }
  // kapradí uvnitř plochy podél krajů cesty
  for (let i = 0; i < 420; i++) {
    const x = WORLD.minX + r() * (WORLD.maxX - WORLD.minX), z = WORLD.minZ + r() * (WORLD.maxZ - WORLD.minZ);
    const onPath = Math.abs(x) < 4.5 && z < -6;
    const onTemple = Math.abs(x) < 9.8 && z < -18.6;
    const testArea = Math.abs(x) < 5.5 && z > -6;
    if (onPath || onTemple || testArea) continue;
    const s = 0.5 + r() * 1.1;
    put(fronds, x, -0.1, z, s * 1.4, s, 0.85);
  }
  // stromy kolem plochy
  for (let i = 0; i < 520; i++) {
    const x = -34 + r() * 68, z = -62 + r() * 80;
    if (!outside(x, z, 1.5)) continue;
    tree(x, z, 3.5 + r() * r() * 8);
  }
  // pár stromů uvnitř plochy mimo cestu
  for (const [x, z] of [[-9, -9], [10, -11], [-11.5, -18], [11.5, -21], [-11, -33], [11, -36], [-7.5, -13.5], [8, -6]]) {
    tree(x, z, 7 + r() * 3);
    colliders.push({ x, z, r: 0.45 });
  }
  // vzdálený les: jen koruny u země
  for (let i = 0; i < 700; i++) {
    const a = r() * 6.283, d = 36 + r() * 30;
    const s = 4 + r() * 4;
    put(clumps, Math.cos(a) * d, r() * 2 - 0.5, Math.sin(a) * d - 14, s * 1.4, s, 0.7);
  }
  // střední patro mezi kmeny: zakryje hlínu a tyče při pohledu shora
  for (let i = 0; i < 1500; i++) {
    const x = -36 + r() * 72, z = -64 + r() * 84;
    if (!outside(x, z, 2.5)) continue;
    const s = 2.6 + r() * 2.6;
    put(clumps, x, -0.4 + r() * r() * 2.2, z, s * 1.35, s, 0.6 + r() * 0.45);
  }
  // porost zakořeněný na ochozech pyramidy
  for (const p of ledges) {
    const s = 0.35 + r() * 0.75;
    put(fronds, p.x, p.y - 0.08, p.z, s * 1.5, s, 0.9);
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const geo = crossGeometry();
  for (const [list, tex] of [[clumps, clumpTexture(false)], [fronds, clumpTexture(true)]]) {
    const mat = addSway(new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }), 'transformed.y', 0.03);
    // dvě poloviny podle z, aby šlo odříznout to, co je za zády
    for (const half of [list.filter((c) => c.z > -17), list.filter((c) => c.z <= -17)]) {
      const mesh = new THREE.InstancedMesh(geo, mat, half.length);
      half.forEach((c, i) => {
        mesh.setMatrixAt(i, m.compose(new THREE.Vector3(c.x, c.y, c.z), q.setFromAxisAngle(up, c.yaw), new THREE.Vector3(c.w, c.h, c.w)));
        mesh.setColorAt(i, c.color);
      });
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  }

  const trunkGeo = crookedTrunk(0.55, 5, 4, 1.3);
  const tm = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length);
  trunks.forEach((t, i) => tm.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, 0, t.z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, hash(t.x, t.z) * Math.PI * 2), new THREE.Vector3(t.w, t.h, t.w))));
  tm.computeBoundingSphere();
  scene.add(tm);

  mountains(scene);
}
