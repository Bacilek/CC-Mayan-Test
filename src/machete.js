import * as THREE from 'three';
import { CHOP } from './config.js';

// Pózy v prostoru kamery: g = úchop, d = směr čepele, f = směr plochy čepele
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function pose(g, d, f) {
  const y = d.clone().normalize();
  const z = f.clone().addScaledVector(y, -f.dot(y)).normalize();
  const x = y.clone().cross(z);
  return { p: g, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) };
}
const IDLE = pose(V(0.27, -0.27, -0.50), V(-0.30, 0.78, -0.55), V(0.3, 0.15, 0.94));

// Každý sek: start -> střed -> konec (střídají se)
const SWINGS = [
  [ // zprava shora doleva dolů
    pose(V(0.36, 0.02, -0.46), V(0.75, 0.65, -0.15), V(0, 0.2, 1)),
    pose(V(0.10, -0.12, -0.55), V(-0.15, 0.25, -0.96), V(-0.6, 0.7, 0.2)),
    pose(V(-0.22, -0.33, -0.45), V(-0.92, -0.30, -0.28), V(0, 0.9, -0.4)),
  ],
  [ // zleva shora doprava dolů
    pose(V(-0.20, 0.04, -0.48), V(-0.75, 0.65, -0.15), V(0, 0.2, 1)),
    pose(V(0.02, -0.12, -0.55), V(0.10, 0.25, -0.96), V(0.6, 0.7, 0.2)),
    pose(V(0.34, -0.34, -0.45), V(0.92, -0.30, -0.28), V(0, 0.9, -0.4)),
  ],
];
for (const s of SWINGS) for (const p of s) { p.p.z -= 0.09; p.p.y -= 0.02; }
const BLADE_FROM = 0.10, BLADE_TO = 0.62;

function buildModel() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.018, 0.07); shape.lineTo(-0.024, 0.45);
  shape.quadraticCurveTo(-0.03, 0.6, 0.0, 0.64);
  shape.quadraticCurveTo(0.055, 0.6, 0.052, 0.48);
  shape.lineTo(0.02, 0.07); shape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 8 });
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#8d8a84'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const rust = Math.random() < 0.3;
    c.fillStyle = rust ? `rgba(${110 + Math.random() * 50},${55 + Math.random() * 25},25,0.35)` : `rgba(${Math.random() < 0.5 ? '40,38,34' : '215,212,200'},0.18)`;
    c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * (rust ? 12 : 2), rust ? 2 + Math.random() * 10 : 6 + Math.random() * 40);
  }
  const bladeTex = new THREE.CanvasTexture(cv);
  bladeTex.colorSpace = THREE.SRGBColorSpace;
  bladeTex.wrapS = bladeTex.wrapT = THREE.RepeatWrapping;
  bladeTex.repeat.set(8, 2);
  g.add(new THREE.Mesh(bladeGeo, new THREE.MeshStandardMaterial({ map: bladeTex, metalness: 0.35, roughness: 0.34, emissive: 0x14161a })));

  const wood = new THREE.MeshStandardMaterial({ color: 0x5a2c12, roughness: 0.6 });
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.13, 4, 10), wood);
  handle.scale.z = 0.75; handle.position.y = 0.005;
  g.add(handle);
  const rivet = new THREE.MeshStandardMaterial({ color: 0xb09050, metalness: 0.9, roughness: 0.3 });
  for (const y of [-0.04, 0.045]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.032, 8), rivet);
    m.rotation.x = Math.PI / 2; m.position.y = y; g.add(m);
  }

  // pravá ruka svírající rukojeť
  const skin = new THREE.MeshStandardMaterial({ color: 0x8c7060, roughness: 0.8 });
  const capsule = (a, b, r, mat = skin) => {
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    g.add(m);
    return m;
  };
  for (let i = 0; i < 4; i++) {
    const y = 0.042 - i * 0.025;
    capsule(V(0.026, y, 0.018), V(0.006, y, 0.034), 0.0115);
    capsule(V(0.006, y, 0.034), V(-0.024, y - 0.002, 0.016), 0.011);
    capsule(V(-0.024, y - 0.002, 0.016), V(-0.020, y - 0.004, -0.012), 0.0105);
    capsule(V(0.026, y, 0.018), V(0.030, y - 0.008, -0.016), 0.012);
  }
  capsule(V(0.024, -0.03, -0.012), V(0.004, 0.035, -0.027), 0.014);
  capsule(V(0.004, 0.035, -0.027), V(-0.016, 0.058, -0.016), 0.0115);
  capsule(V(0.020, -0.004, -0.014), V(0.030, -0.07, -0.004), 0.032);
  return g;
}

const ease = (t) => t * t * (3 - 2 * t);

// Předloktí zvlášť: vede od zápěstí k lokti, který zůstává pod okrajem obrazu,
// takže se při seku nikdy neotočí proti oku.
const WRIST = V(0.030, -0.07, -0.004), ELBOW = V(0.46, -0.62, -0.30);
function buildArm() {
  const arm = new THREE.Group();
  const part = (r0, r1, from, to, color, roughness) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, to - from, 12).translate(0, (from + to) / 2, 0), new THREE.MeshStandardMaterial({ color, roughness }));
    arm.add(m);
  };
  part(0.031, 0.046, 0, 0.62, 0x8c7060, 0.8);    // délka 1 = zápěstí → loket
  part(0.052, 0.058, 0.52, 1.1, 0x4a4430, 0.95); // rukáv
  return arm;
}
const TRAIL = 14;

// Šmouha za čepelí: pás z posledních poloh, slábne ke konci
function buildTrail() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  const idx = [];
  for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false }));
  m.frustumCulled = false;
  m.renderOrder = 30;
  return m;
}

export class Machete {
  constructor(camera, vegetation, onHit, onSwing) {
    this.onSwing = onSwing;
    this.trail = buildTrail();
    this.history = [];
    camera.add(this.trail);
    this.veg = vegetation;
    this.onHit = onHit;
    this.model = buildModel();
    this.model.position.copy(IDLE.p);
    this.model.quaternion.copy(IDLE.q);
    camera.add(this.model);
    this.arm = buildArm();
    camera.add(this.arm);
    this.camera = camera;
    this.phase = 'idle';
    this.t = 0;
    this.index = 0;
    this.speed = 1;
    this.hits = 0;
    this.bob = 0;
    this.prev = [V(0, 0, 0), V(0, 0, 0)];
    this.cur = [V(0, 0, 0), V(0, 0, 0)];
    this.near = new Set();
    this.queued = false;
  }

  swing() {
    if (this.phase !== 'idle') { if (this.phase === 'recover') this.queued = true; return; }
    this.phase = 'windup';
    this.t = 0;
    this.speed = 1;
    this.index = 1 - this.index;
  }

  setPose(a, b, k) {
    this.model.position.lerpVectors(a.p, b.p, k);
    this.model.quaternion.slerpQuaternions(a.q, b.q, k);
  }

  swingPose(k) {
    const [a, b, c] = SWINGS[this.index];
    if (k < 0.5) this.setPose(a, b, k * 2);
    else this.setPose(b, c, k * 2 - 1);
  }

  // konce čepele v prostoru kamery
  blade(out) {
    this.model.updateMatrix();
    out[0].set(0, BLADE_FROM, 0).applyMatrix4(this.model.matrix);
    out[1].set(0, BLADE_TO, 0).applyMatrix4(this.model.matrix);
  }

  updateArm() {
    this.model.updateMatrix();
    const wrist = this.arm.position.copy(WRIST).applyMatrix4(this.model.matrix);
    const dir = ELBOW.clone().sub(wrist);
    this.arm.scale.y = dir.length();
    this.arm.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  }

  updateTrail(dt) {
    if (this.phase !== 'swing') this.history.splice(Math.max(0, this.history.length - Math.ceil(dt * 120)));
    const { position, color } = this.trail.geometry.attributes;
    const n = this.history.length;
    this.trail.visible = n > 1;
    for (let i = 0; i < TRAIL; i++) {
      const h = this.history[Math.min(i, n - 1)];
      if (!h) return;
      const k = Math.max(0, 1 - i / n) * 0.16;
      position.setXYZ(i * 2, h[0].x, h[0].y, h[0].z);
      position.setXYZ(i * 2 + 1, h[1].x, h[1].y, h[1].z);
      color.setXYZ(i * 2, 0, 0, 0);
      color.setXYZ(i * 2 + 1, k, k * 0.9, k * 0.75);
    }
    position.needsUpdate = color.needsUpdate = true;
  }

  update(dt, moving) {
    this.animate(dt, moving);
    this.updateArm();
    this.updateTrail(dt);
  }

  animate(dt, moving) {
    if (this.phase === 'idle') {
      this.bob += dt * (moving ? 9 : 1.6);
      const a = moving ? 0.012 : 0.003;
      this.model.position.set(IDLE.p.x + Math.cos(this.bob * 0.5) * a, IDLE.p.y + Math.sin(this.bob) * a, IDLE.p.z);
      this.model.quaternion.copy(IDLE.q);
      return;
    }
    if (this.phase === 'windup') {
      this.t += dt / CHOP.windupTime;
      this.setPose(IDLE, SWINGS[this.index][0], ease(Math.min(1, this.t)));
      if (this.t >= 1) { this.phase = 'swing'; this.t = 0; this.blade(this.prev); this.u = 0; this.history.length = 0; this.onSwing?.(); }
    } else if (this.phase === 'swing') {
      // u = čas seku, t = poloha na dráze (prudký start, doznění na konci).
      // Pevné podkroky, aby při nízkém FPS čepel nic nepřeskočila.
      let left = (dt / CHOP.swingTime) * this.speed;
      this.camera.updateMatrixWorld();
      while (left > 0 && this.u < 1) {
        const step = Math.min(left, 0.022, 1 - this.u);
        left -= step;
        this.u += step;
        this.t = 1 - Math.pow(1 - this.u, CHOP.snap);
        this.swingPose(this.t);
        this.blade(this.cur);
        this.sweep();
        this.history.unshift([this.cur[0].clone().lerp(this.cur[1], 0.35), this.cur[1].clone()]);
        if (this.history.length > TRAIL) this.history.pop();
        this.prev[0].copy(this.cur[0]);
        this.prev[1].copy(this.cur[1]);
      }
      this.speed += (1 - this.speed) * Math.min(1, dt * 10);
      if (this.u >= 1) { this.phase = 'recover'; this.t = 0; }
    } else {
      this.t += dt / CHOP.recoverTime;
      this.setPose(SWINGS[this.index][2], IDLE, ease(Math.min(1, this.t)));
      if (this.t >= 1) {
        this.phase = 'idle';
        if (this.queued) { this.queued = false; this.swing(); }
      }
    }
  }

  // Zasaženo je to, co leží (z pohledu hráče) v ploše, kterou čepel právě přejela,
  // a zároveň není dál než CHOP.reach.
  sweep() {
    const proj = (v) => ({ x: v.x / -v.z, y: v.y / -v.z });
    const a = proj(this.prev[0]), b = proj(this.prev[1]), c = proj(this.cur[1]), d = proj(this.cur[0]);
    const tris = [[a, b, c], [a, c, d]];
    const cam = this.camera;
    const inv = cam.matrixWorldInverse;
    const push = this.cur[1].clone().sub(this.prev[1]).applyQuaternion(cam.quaternion).normalize();
    const p = V(0, 0, 0);
    for (const item of this.veg.near(cam.position.x, cam.position.z, CHOP.reach + 0.2, this.near)) {
      if (!item.alive) continue;
      for (const wp of item.points) {
        p.copy(wp).applyMatrix4(inv);
        if (p.z > -0.1 || p.length() > CHOP.reach) continue;
        const q = { x: p.x / -p.z, y: p.y / -p.z };
        const pad = (item.radius + CHOP.hitPadding) / -p.z;
        if (tris.some((t) => distToTri(q, t) <= pad)) {
          const res = item.kind === 3 ? CHOP.stemResistance : CHOP.leafResistance;
          this.speed = Math.max(CHOP.minSpeed, this.speed - res);
          this.hits++;
          this.veg.cut(item, wp, push);
          this.onHit(item);
          break;
        }
      }
    }
  }
}

function distToTri(p, [a, b, c]) {
  const side = (u, v) => (v.x - u.x) * (p.y - u.y) - (v.y - u.y) * (p.x - u.x);
  const s1 = side(a, b), s2 = side(b, c), s3 = side(c, a);
  if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) return 0;
  const seg = (u, v) => {
    const dx = v.x - u.x, dy = v.y - u.y;
    const t = Math.max(0, Math.min(1, ((p.x - u.x) * dx + (p.y - u.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - u.x - dx * t, p.y - u.y - dy * t);
  };
  return Math.min(seg(a, b), seg(b, c), seg(c, a));
}
