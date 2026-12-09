import * as THREE from 'three';
import { rng, leafTexture, barkTextures } from './textures.js';
import { CHOP, FOLIAGE } from './config.js';
import { crookedTrunk, bendAt, hash } from './wood.js';

const STEM_BEND = 4.5; // prohnutí stonku v násobcích jeho tloušťky

export const windUniform = { value: 0 };
const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// Pohupování ve vertex shaderu; weight = jak moc se vrchol hýbe (GLSL výraz)
// depth = falešný stín v porostu: u země tma, vršky světlé (jen pro MeshStandardMaterial)
export function addSway(material, weight, amp = 0.045, depth = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniform;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelMatrix * mvPosition;
      float ph = mvPosition.x * 1.7 + mvPosition.z * 2.3;
      float w = ${weight};
      mvPosition.x += (sin(uTime * 1.3 + ph) + 0.4 * sin(uTime * 3.7 + ph * 2.0)) * ${amp.toFixed(4)} * w;
      mvPosition.z += cos(uTime * 1.1 + ph * 1.3) * ${amp.toFixed(4)} * w;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`
    );
    if (!depth) return;
    shader.vertexShader = 'varying float vHeight;\n' + shader.vertexShader.replace(
      'mvPosition = viewMatrix * mvPosition;', 'vHeight = mvPosition.y;\n      mvPosition = viewMatrix * mvPosition;');
    const { floor, top, from, to } = FOLIAGE;
    shader.fragmentShader = 'varying float vHeight;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float shade = mix(${floor.toFixed(3)}, ${top.toFixed(3)}, smoothstep(${from.toFixed(3)}, ${to.toFixed(3)}, vHeight));
      diffuseColor.rgb *= shade;
      // prosvítání v barvě listu, jinak by suché a tmavé listy zůstaly zelené
      totalEmissiveRadiance *= shade * shade * clamp(vColor.rgb * 5.0, 0.0, 2.0);`
    );
  };
  material.customProgramCacheKey = () => weight + amp + depth;
  return material;
}

// List podél +Y (délka 1), prohnutý a zlomený podél střední žíly
function leafGeometry(widthAt, segs = 11) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    // řezy zhuštěné u řapíku a špičky, kde se obrys láme nejvíc
    const u = i / segs, t = u + ((1 - Math.cos(Math.PI * u)) / 2 - u) * 0.6;
    const w = widthAt(t) * 0.5;
    const bend = -0.28 * t * t;
    // střední žíla mírně do oblouku, ať obrys nemá dlouhé rovné úseky
    const sway = 0.035 * Math.sin(Math.PI * 1.5 * t) * t;
    for (const s of [-1, 0, 1]) {
      // zvlněný okraj; každá strana v jiné fázi, ať list není souměrný
      // (nízká frekvence: vyšší se na řezech mění v cikcak)
      const ripple = s ? Math.sin(t * 7 + s * 1.3) * w * 0.11 : 0;
      pos.push(s * w + sway, t, bend + Math.abs(s) * w * 0.35 + ripple);
      uv.push(0.5 + s * 0.5 * Math.min(1, widthAt(t) * 2.5), t);
    }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < 2; k++) {
    const a = i * 3 + k, b = a + 1, c = a + 3, d = a + 4;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Utržený kus listu: nepravidelný zubatý obrys, prohnutý podél žilky (textura ze středu listu)
function scrapGeometry() {
  const edge = [[0.05, 0.62], [0.3, 0.28], [0.22, 0.12], [0.42, -0.14], [0.2, -0.5], [0.03, -0.36],
    [-0.24, -0.46], [-0.36, -0.08], [-0.21, 0.04], [-0.3, 0.33]];
  const pos = [0, 0, 0], uv = [0.5, 0.5], idx = [];
  edge.forEach(([x, y], i) => {
    pos.push(x, y, Math.abs(x) * 0.7 - y * y * 0.5);
    uv.push(0.5 + x, 0.5 + y * 0.5);
    idx.push(0, 1 + ((i + 1) % edge.length), 1 + i);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Obrys: oblá ramena u řapíku (base < 1) a protažená špička (tip > 1)
const outline = (max, base, tip) => (t) => max * Math.pow(Math.sin(Math.PI * Math.pow(t, base)), tip) + 0.015 * (1 - t);

const KINDS = [
  // široký list (monstera / filodendron)
  { width: 0.62, geo: () => leafGeometry(outline(0.62, 0.68, 0.9)) },
  // dlouhý úzký list (palma / kapradina)
  { width: 0.17, geo: () => leafGeometry(outline(0.17, 0.8, 1.1), 9) },
  // oválný malý list (keř / liána)
  { width: 0.5, geo: () => leafGeometry(outline(0.5, 0.8, 0.85), 7) },
];

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _c = new THREE.Color(), _d = new THREE.Vector3(), _e = new THREE.Euler();

export class Vegetation {
  constructor(scene, env) {
    this.scene = scene;
    this.env = env;
    this.items = [];          // sekatelné listy a stonky
    this.falling = [];
    this.grid = new Map();    // prostorový hash 0.5 m (XZ)
    const r = (this.rand = rng(42));
    const { map: tex, normalMap } = leafTexture();
    const leafMat = addSway(new THREE.MeshStandardMaterial({
      map: tex, normalMap,side: THREE.DoubleSide, roughness: 0.62, metalness: 0,
      emissive: 0x1c2a08, emissiveMap: tex,   // náhrada prosvítání proti slunci
    }), 'transformed.y', 0.045, true);
    const bark = barkTextures();
    const stemMat = addSway(new THREE.MeshStandardMaterial({ ...bark, color: 0xd8e890, emissive: 0x141c06 }), '0.25', 0.02, true);
    const stemGeo = crookedTrunk(0.65, 5, 5, STEM_BEND, 0.12);

    const specs = [[], [], [], []]; // 3 druhy listů + stonky
    this.layout(specs, r);

    // instance po pásech podle z, aby šlo odříznout porost mimo záběr
    const geos = [0, 1, 2].map((k) => KINDS[k].geo()).concat(stemGeo);
    specs.forEach((list, kind) => {
      const bands = new Map();
      for (const it of list) {
        const key = Math.floor(it.pos.z / 8) + (it.decor ? '-d' : '');
        if (!bands.has(key)) bands.set(key, []);
        bands.get(key).push(it);
      }
      for (const [key, band] of bands) {
        const mesh = new THREE.InstancedMesh(geos[kind], kind < 3 ? leafMat : stemMat, band.length);
        mesh.castShadow = !key.endsWith('-d');
        mesh.receiveShadow = true;
        band.forEach((it, i) => {
          it.mesh = mesh; it.index = i; it.kind = kind; it.alive = true;
          mesh.setMatrixAt(i, it.matrix);
          mesh.setColorAt(i, it.color);
          if (!it.decor) this.register(it);
        });
        mesh.computeBoundingSphere();
        scene.add(mesh);
      }
    });

    // padající díly a úlomky: pevné kruhové zásobníky
    const pool = (geo, mat, n) => {
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      mesh.frustumCulled = false;
      for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, ZERO); mesh.setColorAt(i, _c.set(1, 1, 1)); }
      scene.add(mesh);
      return { mesh, n, next: 0, slots: new Array(n).fill(null) };
    };
    const plain = new THREE.MeshStandardMaterial({ map: tex, normalMap,side: THREE.DoubleSide, roughness: 0.7, emissive: 0x1c2a08, emissiveMap: tex });
    this.fallPools = [0, 1, 2].map((k) => pool(geos[k], plain, 160));
    this.fallPools.push(pool(stemGeo, new THREE.MeshStandardMaterial({ ...bark, color: 0xd8e890 }), 48));
    this.chips = pool(scrapGeometry(), plain, 600);
    // třísky ze stonku: protažené vřeteno s roztřepenými konci
    const splinter = new THREE.OctahedronGeometry(0.5).scale(0.34, 1.3, 0.2);
    this.splinters = pool(splinter, new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: 0x181a08, flatShading: true }), 200);
  }

  // Stojí rostlina v kameni? (s rezervou na délku listů)
  inStone(x, z, margin = 0.4) {
    if (Math.abs(z + 4.8) < 0.45 + margin && Math.abs(x) > 1.5 - margin && Math.abs(x) < 5 + margin) return true;
    return this.env.colliders.some((c) => c.r !== undefined && Math.hypot(x - c.x, z - c.z) < c.r + margin);
  }

  leafColor(r, dim = 1) {
    // přesně 3 čísla z generátoru, jinak se přeskládá rozmístění porostu
    let pick = r();
    const [, h, s, l] = FOLIAGE.palette.find(([share]) => (pick -= share) < 0) ?? FOLIAGE.palette[0];
    return new THREE.Color().setHSL(h + (r() - 0.5) * 0.05, s, (l + (r() - 0.5) * 0.12) * dim);
  }

  addLeaf(specs, kind, base, dir, len, color, decor = false, parent = null) {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    // plochu listu natočit spíš vzhůru, s náhodným kroucením
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const want = UP.clone().addScaledVector(dir, -dir.y).normalize();
    const twist = n.angleTo(want) * Math.sign(n.clone().cross(want).dot(dir) || 1) + (this.rand() - 0.5) * 1.4;
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir.clone().normalize(), twist));
    const scale = new THREE.Vector3(len, len, len);
    const matrix = new THREE.Matrix4().compose(base, q, scale);
    const at = (t) => new THREE.Vector3(0, t, -0.28 * t * t).applyMatrix4(matrix);
    const radius = KINDS[kind].width * len * 0.4;
    const item = { matrix, quat: q, pos: base.clone(), scale, color, decor, parent, children: [],
      points: [at(0.2), at(0.55), at(0.9)], radius, weight: kind === 1 ? 0.5 : 1 };
    specs[kind].push(item);
    return item;
  }

  addStem(specs, from, to, thick, decor = false) {
    const d = to.clone().sub(from);
    const len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
    // každý stonek natočit kolem vlastní osy, ať se neohýbají všechny stejným směrem
    q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, hash(from.x, from.z) * Math.PI * 2));
    const scale = new THREE.Vector3(thick, len, thick);
    const n = Math.max(3, Math.ceil(len / 0.15));
    // odchylka prohnutého stonku od přímky v poměrné výšce t
    const offset = (t) => bendAt(t, new THREE.Vector3()).multiplyScalar(STEM_BEND * thick).applyQuaternion(q);
    // odstín od svěže zelené po dřevitě hnědou
    const tone = this.rand(), woody = hash(from.z, from.x);
    const item = { matrix: new THREE.Matrix4().compose(from, q, scale), quat: q, pos: from.clone(), scale, decor,
      color: new THREE.Color(1, 1 - 0.38 * woody, 1 - 0.2 * woody).multiplyScalar(0.55 + tone * 0.55), children: [], radius: thick, weight: 1.5,
      offset, points: Array.from({ length: n }, (_, i) => from.clone().lerp(to, (i + 0.5) / n).add(offset((i + 0.5) / n))) };
    item.hanging = from.y > 0.5;   // liána drží nahoře, spodek visí
    item.top = to.clone();
    item.length = len;
    item.original = { pos: item.pos, top: item.top, length: len, weight: item.weight, points: [...item.points] };
    specs[3].push(item);
    return item;
  }

  // Rostlina: stonek s listy po výšce. Listy nad řezem stonku spadnou s ním.
  plant(specs, x, z, height, kind, decor = false) {
    const r = this.rand;
    const top = new THREE.Vector3(x + (r() - 0.5) * 0.8, height, z + (r() - 0.5) * 0.8);
    const base = new THREE.Vector3(x, 0, z);
    const stem = this.addStem(specs, base, top, 0.012 + r() * 0.012, decor);
    const count = Math.floor(9 + height * 11);
    for (let i = 0; i < count; i++) {
      const t = 0.12 + 0.88 * (i / count) + r() * 0.03;
      const p = base.clone().lerp(top, Math.min(1, t)).add(stem.offset(Math.min(1, t)));
      const a = i * 2.4 + r();
      const dir = new THREE.Vector3(Math.cos(a), -0.25 + r() * 1.0, Math.sin(a)).normalize();
      const len = kind === 1 ? 0.4 + r() * 0.35 : kind === 0 ? 0.24 + r() * 0.2 : 0.15 + r() * 0.13;
      const leaf = this.addLeaf(specs, kind, p, dir, len, this.leafColor(r, decor ? 0.8 : 1), decor, stem);
      stem.children.push(leaf);
    }
  }

  layout(specs, r) {
    const kindPick = () => (r() < 0.45 ? 0 : r() < 0.55 ? 1 : 2);
    // Husté bariéry napříč, kterými je nutné se prosekat
    const barriers = [[1.2, 0.9, 70], [-2.0, 1.0, 76], [-10.5, 1.1, 80]];
    barriers.forEach(([zc, depth, n], b) => {
      for (let i = 0; i < n; i++) {
        const x = -5.8 + 11.6 * ((i + r()) / n), z = zc + (r() - 0.5) * depth;
        if (!this.inStone(x, z)) this.plant(specs, x, z, 1.1 + r() * 1.0, kindPick());
      }
      // liány visící z větve nad bariérou
      const branch = this.env.branches[b];
      for (let i = 0; i < 18; i++) {
        const x = -4.8 + r() * 9.6, y = branch.yAt(x), bottom = 0.7 + r() * 0.8;
        const stem = this.addStem(specs, new THREE.Vector3(x + (r() - 0.5) * 0.12, bottom, zc + (r() - 0.5) * 0.12), new THREE.Vector3(x, y, zc), 0.008);
        for (let k = 0; k < 14; k++) {
          const p = stem.points[Math.floor(r() * stem.points.length)];
          const a = r() * Math.PI * 2;
          stem.children.push(this.addLeaf(specs, 2, p, new THREE.Vector3(Math.cos(a), -0.6, Math.sin(a)).normalize(), 0.09 + r() * 0.09, this.leafColor(r), false, stem));
        }
      }
      // listí porůstající větev
      for (let i = 0; i < 130; i++) {
        const x = -6 + r() * 12, a = r() * Math.PI * 2;
        this.addLeaf(specs, r() < 0.5 ? 0 : 2, new THREE.Vector3(x, branch.yAt(x), zc), new THREE.Vector3(Math.cos(a), r() * 1.2 - 0.7, Math.sin(a)).normalize(), 0.18 + r() * 0.25, this.leafColor(r, 0.7), true);
      }
    });
    // roztroušené keře
    for (let i = 0; i < 90; i++) {
      const x = -8 + r() * 16, z = -18 + r() * 22.6;
      if (Math.hypot(x, z - 3.4) < 1.3 || this.inStone(x, z) || (z < -5.5 && Math.abs(x) < 2)) continue;
      this.plant(specs, x, z, 0.25 + r() * 0.5, kindPick());
    }
    // trsy trávy a kapradí (nesekají se, neblokují); na dlažbě jen řídce ve spárách
    for (let i = 0; i < 1100; i++) {
      const x = -11 + r() * 22, z = -19 + r() * 25;
      const paved = Math.abs(x) < 3.5 && z < -5.4;
      if (this.inStone(x, z, 0.1) || (paved && r() < 0.88)) continue;
      const base = new THREE.Vector3(x, 0, z);
      const col = this.leafColor(r, 0.85);
      for (let k = 0; k < 6; k++) {
        const a = r() * Math.PI * 2;
        this.addLeaf(specs, 1, base, new THREE.Vector3(Math.cos(a), 0.7 + r() * 1.2, Math.sin(a)).normalize(), (0.18 + r() * 0.25) * (paved ? 0.45 : 1), col, true);
      }
    }
  }

  cellKey(x, z) { return (Math.floor(x * 2) + 512) * 1024 + Math.floor(z * 2) + 512; }

  register(item) {
    item.cells = new Set(item.points.map((p) => this.cellKey(p.x, p.z)));
    for (const k of item.cells) {
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(item);
    }
  }

  // Všechny živé sekatelné prvky s bodem do vzdálenosti ~radius od (x,z)
  near(x, z, radius, out = new Set()) {
    out.clear();
    for (let ix = Math.floor((x - radius) * 2); ix <= Math.floor((x + radius) * 2); ix++)
      for (let iz = Math.floor((z - radius) * 2); iz <= Math.floor((z + radius) * 2); iz++) {
        const list = this.grid.get((ix + 512) * 1024 + iz + 512);
        if (list) for (const it of list) if (it.alive) out.add(it);
      }
    return out;
  }

  // Váha překážejícího porostu ve válci kolem hráče (od pasu po hlavu; nižší listí hráč prošlápne)
  // dx,dz = směr pohybu: počítá se jen to, co je před hráčem (na boky a za sebe sekat nejde)
  density(x, z, radius, dx = 0, dz = 0) {
    let sum = 0;
    for (const it of this.near(x, z, radius, this._near || (this._near = new Set()))) {
      for (const p of it.points) {
        if (p.y > 0.9 && p.y < 1.75 && (p.x - x) ** 2 + (p.z - z) ** 2 < radius * radius && (p.x - x) * dx + (p.z - z) * dz >= 0) { sum += it.weight; break; }
      }
    }
    return sum;
  }

  spawn(pool, data, color) {
    const i = pool.next;
    pool.next = (i + 1) % pool.n;
    pool.slots[i] = data;
    pool.mesh.setColorAt(i, color);
    pool.mesh.instanceColor.needsUpdate = true;
  }

  burst(at, count, color, push, pool = this.chips) {
    const wood = pool === this.splinters;
    for (let i = 0; i < count; i++) {
      // většina je drobná drť, občas větší útržek
      const s = 0.016 + Math.random() ** 2 * (wood ? 0.035 : 0.065);
      this.spawn(pool, {
        pos: at.clone().add(_p.randomDirection().multiplyScalar(0.04)),
        vel: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).multiplyScalar(2.2).addScaledVector(push, 1.5),
        quat: new THREE.Quaternion().random(), spin: new THREE.Vector3().randomDirection().multiplyScalar(14),
        scale: new THREE.Vector3(s * (0.6 + Math.random() * 0.7), s * (0.8 + Math.random() * 0.8), s),
        life: 2.5 + Math.random(), drag: wood ? 1.8 : 3.5 + Math.random() * 2,
      }, _c.copy(color).multiplyScalar(0.9 + Math.random() * 0.6));
    }
  }

  detach(item, push) {
    item.alive = false;
    item.mesh.setMatrixAt(item.index, ZERO);
    item.mesh.instanceMatrix.needsUpdate = true;
    this.spawn(this.fallPools[item.kind], {
      pos: item.pos.clone(),
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.8, (Math.random() - 0.5) * 0.6).addScaledVector(push, 1.2),
      quat: item.quat.clone(), spin: new THREE.Vector3().randomDirection().multiplyScalar(item.kind === 3 ? 1.5 : 5),
      scale: item.scale, life: 7, drag: item.kind === 3 ? 0.4 : 2.6,
    }, item.color);
  }

  // Zásah v místě `at`; push = směr pohybu čepele
  cut(item, at, push) {
    if (!item.alive) return;
    if (item.kind < 3) {
      this.detach(item, push);
      this.burst(at, CHOP.debrisPerLeaf, item.color, push);
      return;
    }
    // stonek se přetne v místě zásahu; zbytek zůstane stát (liána viset) a jde sekat znovu
    const hanging = item.hanging;
    const cutAt = at.clone();
    // světlé vnitřní dřevo a pár tmavších cárů kůry a listí
    this.burst(cutAt, CHOP.debrisPerStem, new THREE.Color(0.22, 0.2, 0.07), push, this.splinters);
    this.burst(cutAt, CHOP.debrisPerStem >> 1, new THREE.Color(0.14, 0.2, 0.05), push);
    for (const leaf of item.children) {
      if (leaf.alive && (hanging ? leaf.pos.y <= cutAt.y : leaf.pos.y >= cutAt.y)) this.detach(leaf, push);
    }
    const keep = item.points.filter((p) => (hanging ? p.y > cutAt.y + 0.08 : p.y < cutAt.y - 0.08));
    const length = (hanging ? item.top : item.pos).distanceTo(cutAt);
    // odříznutý kus
    this.spawn(this.fallPools[3], {
      pos: (hanging ? item.pos : cutAt).clone(),
      vel: push.clone().multiplyScalar(1.1).add(_p.set(0, 0.4, 0)),
      quat: item.quat.clone(), spin: new THREE.Vector3().randomDirection().multiplyScalar(1.8),
      scale: new THREE.Vector3(item.scale.x, Math.max(0.05, item.length - length), item.scale.z), life: 6, drag: 0.4,
    }, item.color);
    item.length = length;
    if (hanging) item.pos = cutAt; else item.top = cutAt;
    item.points = keep;
    item.weight = 0.6;
    if (!keep.length || length < 0.2) { item.alive = false; item.mesh.setMatrixAt(item.index, ZERO); }
    else item.mesh.setMatrixAt(item.index, _m.compose(item.pos, item.quat, _s.set(item.scale.x, length, item.scale.z)));
    item.mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    const pools = [...this.fallPools, this.chips, this.splinters];
    for (const pool of pools) {
      let dirty = false;
      for (let i = 0; i < pool.n; i++) {
        const f = pool.slots[i];
        if (!f) continue;
        dirty = true;
        f.life -= dt;
        if (f.life <= 0) { pool.slots[i] = null; pool.mesh.setMatrixAt(i, ZERO); continue; }
        if (f.pos.y > 0.025) {
          f.vel.y -= 9.8 * dt;
          f.vel.multiplyScalar(Math.exp(-f.drag * dt));
          f.pos.addScaledVector(f.vel, dt);
          _d.copy(f.spin).multiplyScalar(dt);
          f.quat.multiply(_q.setFromEuler(_e.set(_d.x, _d.y, _d.z)));
        } else if (!f.landed) {
          f.landed = true;
          f.pos.y = 0.015 + Math.random() * 0.02;
          f.quat.setFromEuler(_e.set(-Math.PI / 2, 0, Math.random() * 6.28));
        }
        const fade = Math.min(1, f.life);
        pool.mesh.setMatrixAt(i, _m.compose(f.pos, f.quat, _p.copy(f.scale).multiplyScalar(fade)));
      }
      if (dirty) pool.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  reset() {
    for (const list of this.grid.values()) for (const it of list) {
      it.alive = true;
      if (it.kind === 3) Object.assign(it, it.original, { points: [...it.original.points] });
      it.mesh.setMatrixAt(it.index, it.matrix);
      it.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
