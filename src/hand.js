import * as THREE from 'three';

// Pravá ruka svírající rukojeť jako jeden souvislý povrch: články jsou zúžené kapsle
// ve vzdálenostním poli, hladce spojené a převedené na síť (surface nets).
// Souřadnice jsou v prostoru modelu mačety (y = osa rukojeti).
const CELL = 0.0024;
const MIN = [-0.046, -0.112, -0.052], MAX = [0.072, 0.082, 0.056];

// řetěz = body [x, y, z, poloměr]
const CHAINS = [];
for (let i = 0; i < 4; i++) {
  const y = 0.042 - i * 0.0245, s = [1, 1.03, 0.98, 0.88][i];
  CHAINS.push([
    [0.029, y - 0.006, -0.012, 0.0125 * s],
    [0.028, y, 0.020, 0.0118 * s], // kloub
    [0.005, y, 0.034, 0.0106 * s],
    [-0.022, y - 0.002, 0.018, 0.0098 * s],
    [-0.021, y - 0.004, -0.008, 0.0085 * s],
  ]);
}
CHAINS.push([[0.022, -0.038, -0.014, 0.019], [0.012, 0.012, -0.027, 0.0135], [-0.002, 0.040, -0.027, 0.0112], [-0.015, 0.058, -0.017, 0.0092]]); // palec
const PALM = [
  [[0.029, 0.030, -0.008, 0.013], [0.026, -0.030, -0.010, 0.022]],
  [[0.029, -0.026, -0.006, 0.014], [0.027, -0.040, -0.008, 0.020]],
  [[0.024, -0.026, -0.010, 0.025], [0.030, -0.074, -0.004, 0.031]],
  [[0.030, -0.074, -0.004, 0.031], [0.040, -0.092, -0.010, 0.030]], // zápěstí
];

function segment(x, y, z, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (a[3] + (b[3] - a[3]) * t);
}
function smin(a, b, k) {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

const parts = new Float64Array(CHAINS.length); // vzdálenost ke každému prstu, pro stín v rýhách
function field(x, y, z) {
  let d = 1;
  for (let c = 0; c < CHAINS.length; c++) {
    let f = 1;
    for (let i = 1; i < CHAINS[c].length; i++) f = smin(f, segment(x, y, z, CHAINS[c][i - 1], CHAINS[c][i]), 0.003);
    parts[c] = f;
    d = smin(d, f, 0.0016);
  }
  let palm = 1;
  for (const [a, b] of PALM) palm = smin(palm, segment(x, y, z, a, b), 0.012);
  return smin(d, palm, 0.009);
}

export function buildHand() {
  const n = MIN.map((m, i) => Math.ceil((MAX[i] - m) / CELL) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const values = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    values[at(i, j, k)] = field(MIN[0] + i * CELL, MIN[1] + j * CELL, MIN[2] + k * CELL);
  }

  // jeden vrchol v každé buňce, kterou prochází povrch
  const position = [], normal = [], color = [], index = [];
  const vertex = new Int32Array(values.length).fill(-1);
  const base = new THREE.Color(0x8c7060), flush = new THREE.Color(0x8a5648), shade = new THREE.Color(0x3d2a22), c = new THREE.Color();
  const e = 0.0008;
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let x = 0, y = 0, z = 0, count = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue;
      const b = a | bit;
      const va = values[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
      const vb = values[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      x += (a & 1) + (bit === 1 ? t : 0); y += ((a >> 1) & 1) + (bit === 2 ? t : 0); z += (a >> 2) + (bit === 4 ? t : 0);
      count++;
    }
    if (!count) continue;
    x = MIN[0] + (i + x / count) * CELL; y = MIN[1] + (j + y / count) * CELL; z = MIN[2] + (k + z / count) * CELL;
    vertex[at(i, j, k)] = position.length / 3;
    position.push(x, y, z);
    const g = new THREE.Vector3(
      field(x + e, y, z) - field(x - e, y, z),
      field(x, y + e, z) - field(x, y - e, z),
      field(x, y, z + e) - field(x, y, z - e),
    ).normalize();
    normal.push(g.x, g.y, g.z);

    // barva: prokrvené klouby a bříška, tmavé rýhy mezi prsty, jemná skvrnitost
    field(x, y, z);
    let first = 1, second = 1;
    for (const v of parts) { if (v < first) { second = first; first = v; } else if (v < second) second = v; }
    let joint = 0;
    for (const chain of CHAINS) for (let p = 1; p < chain.length - 1; p++) {
      const q = chain[p];
      joint = Math.max(joint, 1 - Math.hypot(x - q[0], y - q[1], z - q[2]) / (q[3] * 1.5));
    }
    const noise = Math.sin(x * 910 + Math.sin(y * 730)) * Math.sin(z * 870 + Math.sin(x * 610));
    c.copy(base).lerp(flush, Math.min(1, joint * 1.8));
    c.lerp(shade, Math.max(0, 1 - Math.max(0, second) / 0.0045) * 0.75);
    c.multiplyScalar(1 + noise * 0.09);
    color.push(c.r, c.g, c.b);
  }

  // čtyřúhelník pro každou hranu mřížky, která protíná povrch
  const step = [1, n[0], n[0] * n[1]];
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const p = at(i, j, k), inside = values[p] < 0;
    for (let axis = 0; axis < 3; axis++) {
      if (inside === (values[p + step[axis]] < 0)) continue;
      const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3];
      const q = [vertex[p - u - v], vertex[p - v], vertex[p], vertex[p - u]];
      if (!inside) q.reverse();
      index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setIndex(index);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }));
}
