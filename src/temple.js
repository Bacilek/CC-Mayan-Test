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

// Šlahouny s listy přes hrany ochozů, vše v jedné síti (statické, bez kolizí).
function buildVines(spots, r) {
  const pos = [], col = [];
  const c = new THREE.Color();
  const tri = (a, b, d) => {
    pos.push(...a, ...b, ...d);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
  };
  for (const s of spots) {
    const tx = -s.nz, tz = s.nx;   // směr podél hrany
    const strands = 3 + Math.floor(r() * 5);
    for (let k = 0; k < strands; k++) {
      const off = (r() - 0.5) * 0.55, len = 0.2 + r() * r() * 0.95;
      for (let t = -0.12; t < len; t += 0.075) {
        // část před hranou leží na plošině, zbytek visí dolů
        const out = t < 0 ? t * 2 : 0.02 + r() * 0.05, y = s.y + (t < 0 ? 0.03 : -t);
        const u = off + (r() - 0.5) * 0.09;
        const p = [s.x + tx * u + s.nx * out, y, s.z + tz * u + s.nz * out];
        const w = 0.028 + r() * 0.028, lean = (r() - 0.5) * 0.16, lift = 0.02 + r() * 0.07;
        const q = (side, down, fwd) => [p[0] + tx * side + s.nx * fwd, p[1] - down, p[2] + tz * side + s.nz * fwd];
        c.setHSL(0.2 + r() * 0.09, 0.6 + r() * 0.2, 0.035 + r() * 0.08);
        const tip = q(lean, 0.12 + r() * 0.07, lift);
        tri(p, q(-w, 0.05, lift * 0.6), tip);
        tri(p, tip, q(w, 0.05, lift * 0.6));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }));
  mesh.receiveShadow = true;
  return mesh;
}

export function buildTemple(scene, stone, colliders) {
  const parts = [], dark = [], carved = [];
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
    box(w - 0.4, 0.26, d - 0.4, 0, y + TIER_H - 0.13, CZ);   // deska římsy
    box(w - 0.08, 0.18, d - 0.08, 0, y + 0.09, CZ);          // sokl
  }

  // Čtyři stěny stupně: at(u, v) převede polohu podél stěny a vysunutí od středu na [x, z].
  const sides = (hw, hd) => [
    { len: hw, front: true, at: (u, v) => [u, CZ + hd + v], size: (a, b) => [a, b] },
    { len: hw, at: (u, v) => [u, CZ - hd - v], size: (a, b) => [a, b] },
    { len: hd, at: (u, v) => [hw + v, CZ + u], size: (a, b) => [b, a] },
    { len: hd, at: (u, v) => [-hw - v, CZ + u], size: (a, b) => [b, a] },
  ];
  const vines = [];
  for (let i = 0; i < TIERS; i++) {
    const y = i * TIER_H;
    for (const side of sides(HALF_W - i, HALF_D - i)) {
      // blok kvádru na stěně: u podél, v od líce stupně (záporné = dovnitř)
      const put = (u, yy, v, a, h, b, list) => {
        const [x, z] = side.at(u, v), [w, d] = side.size(a, b);
        box(w, h, d, x, yy, z, list);
      };
      // rozpadlá římsa: kameny různé délky, výšky a vysunutí, občas vylomený
      for (let u = -side.len; u < side.len - 0.05;) {
        const a = Math.min(0.35 + r() * 0.55, side.len - u);
        const broken = r() < 0.14;
        const h = broken ? 0.09 + r() * 0.08 : 0.22 + r() * 0.07;
        const out = broken ? -0.13 : -0.04 + r() * 0.09;
        // horní plocha těsně pod podlahou, aby neblikala s deskou
        put(u + a / 2, y + TIER_H - 0.006 - r() * 0.025 - h / 2 - (broken ? 0.1 : 0), out - 0.16, a - 0.025, h, 0.32);
        // porost přepadávající přes hranu
        if (r() < 0.3 && !(side.front && Math.abs(u) < STAIR_HALF + 0.9)) {
          const [x, z] = side.at(u + a / 2, 0.08), [nx, nz] = side.at(u + a / 2, 1.08);
          vines.push({ x, z, y: y + TIER_H, nx: nx - x, nz: nz - z });
        }
        u += a;
      }
      // reliéfní vlys: rámované panely střídavě s maskou a stupňovitým meandrem
      const n = Math.floor((side.len * 2 - 0.4) / 1.25);
      for (let k = 0; k < n; k++) {
        const u = (k - (n - 1) / 2) * 1.25, mid = y + 0.56;
        if (side.front && Math.abs(u) < STAIR_HALF + 1.0) continue;
        if (r() < 0.1) continue;   // opadaný panel
        const rel = (du, dy, a, h, deep = 0.1) => put(u + du, mid + dy, -0.12 + deep / 2 - 0.01, a, h, deep, carved);
        rel(0, 0.31, 1.05, 0.07, 0.13); rel(0, -0.31, 1.05, 0.07, 0.13);
        rel(-0.49, 0, 0.07, 0.55, 0.13); rel(0.49, 0, 0.07, 0.55, 0.13);
        if ((k + i) % 2) {
          for (const s of [-1, 1]) {
            rel(s * 0.19, 0.1, 0.22, 0.13); rel(s * 0.19, 0.1, 0.08, 0.06, 0.16);   // oči
            rel(s * 0.37, 0, 0.09, 0.4, 0.08);                                       // ušní cívky
          }
          rel(0, 0, 0.1, 0.26, 0.17); rel(0, -0.18, 0.42, 0.07, 0.13); rel(0, 0.22, 0.6, 0.05);
        } else {
          const m = r() < 0.5 ? -1 : 1;
          for (let s = 0; s < 3; s++) rel(m * (-0.31 + s * 0.17), -0.2 + s * 0.065, 0.17, 0.1 + s * 0.13);
          rel(m * 0.18, 0.19, 0.46, 0.09); rel(m * 0.36, 0, 0.1, 0.36); rel(m * 0.24, -0.15, 0.26, 0.08);
        }
      }
    }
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
  box(W, 0.35, T + 0.06, 0, TOP + 2.37, cz + D / 2);                       // překlad nad vchody
  box(W - 0.3, 0.1, D - 0.1, 0, TOP + H - 0.22, cz, dark);                 // strop uvnitř
  // mayská klenba: řady kamenů ustupují od stěn ke středu
  const zb = cz - D / 2 + T / 2;                                           // líc zadní stěny
  for (let k = 0; k < 3; k++) {
    const y = TOP + 2.03 + k * 0.17, d = 0.24 * (k + 1);
    box(W - 2 * T, 0.165, d, 0, y, zb + d / 2, dark);
    if (k) box(W - 2 * T, 0.165, d, 0, y, cz + D / 2 - T / 2 - d / 2, dark);
  }
  // zadní stěna: stéla s maskou nad oltářem, po stranách menší desky
  const rel = (x, y, w, h, deep) => box(w, h, deep, x, TOP + y, zb + deep / 2, carved);
  const plate = (x, y, w, h) => box(w, h, 0.05, x, TOP + y, zb + 0.025, dark);   // tmavý podklad, ať reliéf vystoupí
  plate(0, 1.3, 1.0, 1.3);
  for (const s of [-1, 1]) {
    rel(s * 0.52, 1.3, 0.09, 1.36, 0.13);
    rel(s * 0.2, 1.42, 0.24, 0.15, 0.11); rel(s * 0.2, 1.42, 0.09, 0.07, 0.16);   // oči
    rel(s * 0.39, 1.27, 0.11, 0.34, 0.1); rel(s * 0.39, 1.27, 0.15, 0.13, 0.13);  // ušní cívky
    rel(s * 0.12, 1.0, 0.06, 0.1, 0.13);                                          // zuby
    // boční desky v osách krajních vchodů
    plate(s * 2.1, 1.25, 0.8, 1.2);
    for (let i = 0; i < 4; i++) for (const c of [-0.18, 0.18]) {
      rel(s * 2.1 + c, 0.85 + i * 0.27, 0.27, 0.2, 0.08 + r() * 0.04);            // glyfy
    }
  }
  rel(0, 1.97, 1.2, 0.09, 0.15);
  for (let i = -3; i <= 3; i++) rel(i * 0.13, 1.8 - Math.abs(i) * 0.015, 0.09, 0.22 - Math.abs(i) * 0.03, 0.1);   // čelenka
  rel(0, 1.59, 0.74, 0.08, 0.13); rel(0, 1.27, 0.12, 0.3, 0.17);                  // obočí, nos
  rel(0, 1.07, 0.46, 0.07, 0.14); rel(0, 0.9, 0.46, 0.07, 0.14);                  // ústa
  box(1.3, 0.14, 0.55, 0, TOP + 0.55, zb + 0.34, carved);                         // oltářní deska
  box(1.0, 0.48, 0.4, 0, TOP + 0.24, zb + 0.28);
  colliders.push({ x: 0, z: zb + 0.34, hw: 0.65, hd: 0.28, y: TOP });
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
  const inner = new THREE.Mesh(mergeGeometries(dark), stone.clone());
  inner.material.color.multiplyScalar(0.3);
  scene.add(inner);

  // tesaný kámen: stejná textura ve větším měřítku, aby spáry nepřebily tvar reliéfu
  const reliefGeo = mergeGeometries(carved);
  const ruv = reliefGeo.attributes.uv;
  for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * 0.45, ruv.getY(i) * 0.45);
  const reliefMat = stone.clone();
  reliefMat.color.multiplyScalar(1.25);
  const relief = new THREE.Mesh(reliefGeo, reliefMat);
  relief.castShadow = relief.receiveShadow = true;
  scene.add(relief);
  scene.add(buildVines(vines, r));

  // pochodně u paty schodiště a mezi vchody
  const torches = [];
  for (const s of [-1, 1]) {
    torches.push(new THREE.Vector3(s * (STAIR_HALF + 0.3), 1.45, STAIR_BOTTOM_Z + 0.35));
    const front = new THREE.Vector3(s * 1.18, TOP + 1.75, cz + D / 2 + 0.39);
    front.out = new THREE.Vector3(0, 0, 1);       // stěna je za pochodní, ne vedle
    torches.push(front);
    const inside = new THREE.Vector3(s * 0.76, TOP + 1.45, zb + 0.17);   // po stranách stély
    inside.out = front.out;
    torches.push(inside);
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
