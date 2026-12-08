import * as THREE from 'three';

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Dlaždicovatelný value noise + fbm
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vnoise(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const w = (a) => ((a % p) + p) % p;
  const a = hash(w(xi), w(yi)), b = hash(w(xi + 1), w(yi));
  const c = hash(w(xi), w(yi + 1)), d = hash(w(xi + 1), w(yi + 1));
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(u, v, freq, oct = 5) {
  let s = 0, a = 0.5, f = freq;
  for (let i = 0; i < oct; i++) { s += a * vnoise(u * f, v * f, f); a *= 0.5; f *= 2; }
  return s;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

// pixelFn(u,v) -> [r,g,b,height,roughness]
function bake(size, pixelFn, normalStrength) {
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const [r, g, b, height, ro] = pixelFn(x / size, y / size);
    col.set([r, g, b, 255], i * 4);
    rough.set([255, ro * 255, 0, 255], i * 4);
    h[i] = height;
  }
  const nrm = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const n = new THREE.Vector3();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    n.set((at(x - 1, y) - at(x + 1, y)) * normalStrength, (at(x, y - 1) - at(x, y + 1)) * normalStrength, 1).normalize();
    nrm.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], (y * size + x) * 4);
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nrm), roughnessMap: tex(rough) };
}

// Kamenné kvádry se spárami, zvětráním, prasklinami a mechem (opakuje se po 2 m)
export function stoneTextures(size = 512, mossFrom = 0.46) {
  const rows = 5;
  const r = rng(7);
  const layout = Array.from({ length: rows }, () => {
    const cuts = [r() * 0.2];
    while (cuts[cuts.length - 1] < cuts[0] + 1 - 0.35) cuts.push(cuts[cuts.length - 1] + 0.2 + r() * 0.2);
    cuts.push(cuts[0] + 1);
    return cuts;
  });
  return bake(size, (u, v) => {
    const warp = (fbm(u, v, 8, 4) - 0.5) * 0.045;
    const vv = (v + warp + 1) % 1, uu = (u + warp * 0.7 + 1) % 1;
    const row = Math.floor(vv * rows) % rows;
    const cuts = layout[row];
    const x = uu < cuts[0] ? uu + 1 : uu;
    let k = 0;
    while (k < cuts.length - 2 && x > cuts[k + 1]) k++;
    const edge = Math.min(x - cuts[k], cuts[k + 1] - x, (vv * rows - Math.floor(vv * rows)) / rows, (Math.ceil(vv * rows) - vv * rows) / rows);
    const joint = 1 - smooth(0.003, 0.016, edge);
    const block = hash(row * 31 + k, 5);
    const grain = fbm(u, v, 32, 4);
    const weather = fbm(u + 0.37, v + 0.11, 4, 5);
    const crack = 1 - smooth(0.0, 0.018, Math.abs(fbm(u + 0.7, v + 0.3, 6, 5) - 0.5));
    const moss = smooth(mossFrom, mossFrom + 0.16, fbm(u + 0.21, v + 0.83, 5, 6) + joint * 0.12);
    const stain = smooth(0.5, 0.75, fbm(u * 1, v + 0.5, 10, 4));
    const base = 62 + block * 45 + (grain - 0.5) * 70 + (weather - 0.5) * 80;
    let cr = base * 1.08, cg = base * 0.99, cb = base * 0.86;
    cr = mix(cr, 34, stain * 0.5); cg = mix(cg, 31, stain * 0.5); cb = mix(cb, 26, stain * 0.5);
    const dark = 1 - Math.max(joint * 0.7, crack * 0.35);
    cr *= dark; cg *= dark; cb *= dark;
    const mg = fbm(u, v, 64, 3);
    cr = mix(cr, 30 + mg * 55, moss); cg = mix(cg, 44 + mg * 75, moss); cb = mix(cb, 8 + mg * 20, moss);
    const height = (1 - joint) * (0.55 + block * 0.2 + weather * 0.5) + grain * 0.25 - crack * 0.15 + moss * mg * 0.4;
    return [cr, cg, cb, height, mix(0.82, 1, moss)];
  }, 4.5);
}

export function groundTextures(size = 512) {
  return bake(size, (u, v) => {
    const a = fbm(u, v, 6, 6), g = fbm(u + 0.4, v + 0.2, 48, 3), m = smooth(0.48, 0.64, fbm(u + 0.13, v + 0.57, 5, 5));
    const litter = smooth(0.6, 0.7, fbm(u + 0.9, v + 0.1, 24, 3));
    let r = 34 + a * 52 + g * 24, gg = 25 + a * 36 + g * 18, b = 15 + a * 20 + g * 10;
    r = mix(r, 92, litter * 0.6); gg = mix(gg, 62, litter * 0.6); b = mix(b, 26, litter * 0.6);
    r = mix(r, 26 + g * 40, m); gg = mix(gg, 40 + g * 60, m); b = mix(b, 10 + g * 14, m);
    return [r, gg, b, a + g * 0.5 + litter * 0.2, 0.92];
  }, 3);
}

export function barkTextures(size = 256) {
  return bake(size, (u, v) => {
    const ridge = fbm(u, v * 0.25, 16, 4), g = fbm(u, v, 32, 3), m = smooth(0.45, 0.65, fbm(u + 0.3, v + 0.6, 4, 5));
    let r = 28 + ridge * 80, gg = 21 + ridge * 62, b = 13 + ridge * 38;
    r = mix(r, 28 + g * 40, m); gg = mix(gg, 44 + g * 60, m); b = mix(b, 8 + g * 14, m);
    return [r, gg, b, ridge * 2 + g * 0.5, 0.95];
  }, 3);
}

// Odstíny + žilnatina listu; u = napříč, v = od řapíku ke špičce
export function leafTexture(size = 256) {
  return bake(size, (u, v) => {
    const mid = 1 - smooth(0.006, 0.03, Math.abs(u - 0.5));
    const a = Math.abs(u - 0.5);
    const n = fbm(u, v, 8, 5);
    // postranní žíly: obloukem ke špičce, nepravidelné rozestupy, každá strana jinak
    const warp = (fbm(u + 0.37, v + 0.71, 4, 3) - 0.5) * 0.9;
    const s = ((v - a * 0.6 - a * a * 0.9 + 1) * 6 + warp + (u > 0.5 ? 0.43 : 0)) % 1;
    const d = Math.min(s, 1 - s); // 0 na postranní žíle, 0.5 uprostřed pole
    // tenké a k okraji slábnou, jinak z dálky dělají pruhy
    const side = (1 - smooth(0.01, 0.07, d)) * (1 - smooth(0.15, 0.45, a));
    const l = 150 + (n - 0.5) * 95 + Math.max(mid * 60, side * 32);
    // reliéf jen mělký: šikmé světlo ho jinak zvýrazní do „zebry“ (nebo šum do mramoru)
    const height = smooth(0, 0.25, d) * 0.12 - mid * 1.2 + n * 0.35;
    return [l * 0.95, Math.min(255, l * 1.05), l * 0.8, height, 0.6];
  }, 1.5);
}
