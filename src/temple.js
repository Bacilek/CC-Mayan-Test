import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures.js';

// Stupňovitá pyramida se schodištěm a svatyní (Palenque). Střed v (0, CZ).
export const CZ = -30;
const TIERS = 6, TIER_H = 1.2;
export const TOP = TIERS * TIER_H;
const HALF_W = 9, HALF_D = 8;
const STAIR_HALF = 1.6;
const STAIR_TOP_Z = CZ + HALF_D - (TIERS - 1);   // přední hrana horní plošiny
const STEPS = 36, RUN = 0.22;
export const STAIR_BOTTOM_Z = STAIR_TOP_Z + STEPS * RUN;

// Výška podlahy. Boky pyramidy jsou schody po 1,2 m, které hráč nevyleze.
export function heightAt(x, z) {
  let h = 0;
  for (let i = 0; i < TIERS; i++) {
    if (Math.abs(x) < HALF_W - i && Math.abs(z - CZ) < HALF_D - i) h = (i + 1) * TIER_H;
  }
  if (Math.abs(x) < STAIR_HALF && z >= STAIR_TOP_Z && z < STAIR_BOTTOM_Z) {
    h = Math.max(h, Math.ceil((STAIR_BOTTOM_Z - z) / RUN) * (TOP / STEPS));
  }
  return h;
}

export function buildTemple(scene, stone, colliders) {
  const parts = [], dark = [];
  const r = rng(23);
  // kvádr daný středem a rozměry, UV po 2 m jako u ostatního kamene
  const box = (w, h, d, x, y, z, list = parts) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv, nr = g.attributes.normal;
    const off = r();
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i));
      uv.setXY(i, uv.getX(i) * (ax > 0.5 ? d : w) / 2 + off, uv.getY(i) * (ay > 0.5 ? d : h) / 2 + off);
    }
    g.translate(x, y, z);
    list.push(g);
  };

  for (let i = 0; i < TIERS; i++) {
    const w = (HALF_W - i) * 2, d = (HALF_D - i) * 2, y = i * TIER_H;
    box(w - 0.24, TIER_H - 0.26, d - 0.24, 0, y + (TIER_H - 0.26) / 2, CZ);
    box(w, 0.26, d, 0, y + TIER_H - 0.13, CZ);               // římsa
    box(w - 0.08, 0.18, d - 0.08, 0, y + 0.09, CZ);          // sokl
  }
  // schodiště a jeho zábradlí
  for (let i = 0; i < STEPS; i++) {
    const h = (i + 1) * (TOP / STEPS);
    box(STAIR_HALF * 2, h, RUN, 0, h / 2, STAIR_BOTTOM_Z - (i + 0.5) * RUN);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < STEPS; i += 3) {
      const h = (i + 3) * (TOP / STEPS) + 0.22;
      box(0.45, h, RUN * 3, s * (STAIR_HALF + 0.22), h / 2, STAIR_BOTTOM_Z - (i + 1.5) * RUN);
    }
    box(0.8, 0.9, 0.8, s * (STAIR_HALF + 0.3), 0.45, STAIR_BOTTOM_Z + 0.35);
    colliders.push({ x: s * (STAIR_HALF + 0.3), z: STAIR_BOTTOM_Z + 0.35, r: 0.5 });
  }

  // svatyně: zadní a boční zdi, v průčelí pilíře se třemi vchody
  const cz = CZ - 0.7, W = 6.4, D = 3.0, H = 2.7, T = 0.45;
  const wall = (w, d, x, z) => {
    box(w, H, d, x, TOP + H / 2, z);
    colliders.push({ x, z, hw: w / 2, hd: d / 2, y: TOP });
  };
  wall(W, T, 0, cz - D / 2);
  for (const s of [-1, 1]) wall(T, D, s * (W / 2 - T / 2), cz);
  for (const x of [-2.95, -1.18, 1.18, 2.95]) wall(x > -2 && x < 2 ? 0.7 : 0.5, T, x, cz + D / 2);
  box(W - 0.3, 0.5, D, 0, TOP + H - 0.55, cz, dark);                       // strop uvnitř
  box(W + 0.1, 0.35, D + 0.5, 0, TOP + H, cz);                             // překlad
  box(W + 0.7, 0.18, D + 1.1, 0, TOP + H + 0.26, cz);                      // římsa
  for (let i = 0; i < 4; i++) box(W + 0.2 - i * 0.45, 0.3, D + 0.6 - i * 0.4, 0, TOP + H + 0.5 + i * 0.3, cz);   // sedlová střecha
  box(W - 1.4, 0.16, 1.1, 0, TOP + H + 1.72, cz);
  // střešní hřeben s otvory
  const comb = TOP + H + 1.8;
  for (let level = 0; level < 2; level++) {
    const y = comb + level * 0.62, w = 4.4 - level * 0.7;
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 7) box(0.2, 0.46, 0.4, x, y + 0.23, cz);
    box(w + 0.4, 0.16, 0.55, 0, y + 0.54, cz);
  }
  // reliéfní bloky na vlysu
  for (let x = -2.9; x <= 2.91; x += 0.58) {
    box(0.34, 0.26 + r() * 0.1, 0.14, x, TOP + H + 0.02, cz + D / 2 + 0.28);
  }

  const mesh = new THREE.Mesh(mergeGeometries(parts), stone);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  const inner = new THREE.Mesh(mergeGeometries(dark), new THREE.MeshStandardMaterial({ color: 0x171310, roughness: 1 }));
  scene.add(inner);

  // pochodně u paty schodiště a mezi vchody
  const torches = [];
  for (const s of [-1, 1]) {
    torches.push(new THREE.Vector3(s * (STAIR_HALF + 0.3), 1.45, STAIR_BOTTOM_Z + 0.35));
    torches.push(new THREE.Vector3(s * 1.18, TOP + 1.75, cz + D / 2 + 0.38));
  }

  // místa pro porost na ochozech (nikdy na schodišti)
  const ledges = [];
  for (let i = 0; i < 70; i++) {
    const t = Math.floor(r() * (TIERS - 1)), hw = HALF_W - t - 0.5, hd = HALF_D - t - 0.5;
    const side = Math.floor(r() * 4);
    const x = side < 2 ? (r() * 2 - 1) * hw : side === 2 ? hw : -hw;
    const z = CZ + (side < 2 ? (side ? hd : -hd) : (r() * 2 - 1) * hd);
    if (Math.abs(x) < STAIR_HALF + 1 && z > CZ) continue;
    ledges.push(new THREE.Vector3(x, (t + 1) * TIER_H, z));
  }
  return { torches, ledges };
}
