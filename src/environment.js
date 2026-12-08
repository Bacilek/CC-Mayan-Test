import * as THREE from 'three';
import { stoneTextures, groundTextures, barkTextures, rng } from './textures.js';
import { GFX } from './config.js';
import { SUN_DIR } from './fog.js';
import { buildTemple, STAIR_BOTTOM_Z } from './temple.js';
import { buildJungle } from './jungle.js';

const FOG = new THREE.Color(0x3d3322);

function sky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: SUN_DIR } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.0)).xyww; }`,
    fragmentShader: `
      uniform vec3 sunDir; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.1; a*=0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        float s = max(dot(d, sunDir), 0.0);
        vec3 col = mix(vec3(0.85,0.27,0.035), vec3(0.42,0.065,0.025), smoothstep(0.03,0.3,y));
        col = mix(col, vec3(0.035,0.025,0.05), smoothstep(0.25,0.85,y));
        col += vec3(1.0,0.55,0.15) * (pow(s,10.0)*0.3 + pow(s,120.0)*0.8);
        vec2 uv = d.xz / (d.y + 0.18);
        float c = smoothstep(0.42, 0.62, fbm(uv*1.6 + 3.0));
        float rim = smoothstep(0.45,0.55,fbm(uv*1.6+3.0)) * (1.0 - smoothstep(0.55,0.72,fbm(uv*1.6+3.0)));
        col = mix(col, vec3(0.13,0.055,0.05), c * smoothstep(0.02,0.2,y) * 0.9);
        col += vec3(1.0,0.4,0.08) * rim * (0.25 + pow(s,3.0)) * smoothstep(0.02,0.15,y);
        col += vec3(1.0,0.85,0.5) * smoothstep(0.9993,0.9996,s) * 6.0;
        if (d.y < 0.0) col = mix(col, vec3(0.05,0.045,0.02), smoothstep(0.0,0.15,-d.y));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat);
  m.frustumCulled = false;
  m.renderOrder = 10;
  return m;
}

// Kvádr s UV podle skutečných rozměrů (textura 2 × 2 m)
export function stoneBox(w, h, d, mat, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, nr = g.attributes.normal;
  const off = Math.abs(x * 0.37 + z * 0.61);
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i));
    uv.setXY(i, uv.getX(i) * (ax > 0.5 ? d : w) / 2 + off, uv.getY(i) * (ay > 0.5 ? d : h) / 2 + off);
  }
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function buildEnvironment(scene) {
  const colliders = []; // kruhy {x,z,r}
  scene.fog = new THREE.FogExp2(FOG, 0.034);
  scene.add(sky());

  scene.add(new THREE.HemisphereLight(0xa88a9c, 0x4a5420, 2.7));
  const sun = new THREE.DirectionalLight(0xff9448, 3.6);
  sun.position.copy(SUN_DIR).multiplyScalar(30);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(GFX.shadowSize);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 4, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);
  // chladná výplň zezadu, aby stíny nebyly černé
  const fill = new THREE.DirectionalLight(0x93a8c8, 2.1);
  fill.position.set(-4, 6, 8);
  scene.add(fill);

  const gt = groundTextures();
  for (const t of Object.values(gt)) t.repeat.set(56, 56);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial(gt));
  ground.receiveShadow = true;
  scene.add(ground);

  const st = stoneTextures();
  const stone = new THREE.MeshStandardMaterial({ ...st, normalScale: new THREE.Vector2(1.4, 1.4) });

  // pilíře s pochodněmi
  const torches = [];
  for (const [x, z] of [[-2.1, -0.4], [2.1, -0.4], [-1.6, -3.9], [1.6, -3.9]]) {
    scene.add(stoneBox(0.85, 0.25, 0.85, stone, x, 0.125, z));
    scene.add(stoneBox(0.6, 1.8, 0.6, stone, x, 1.15, z));
    scene.add(stoneBox(0.78, 0.16, 0.78, stone, x, 2.13, z));
    scene.add(stoneBox(0.66, 0.2, 0.66, stone, x, 2.31, z));
    colliders.push({ x, z, r: 0.5 });
    torches.push(new THREE.Vector3(x - Math.sign(x) * 0.47, 1.75, z + 0.18));
  }
  // zeď se stupni za průsekem
  for (const s of [-1, 1]) {
    scene.add(stoneBox(3.4, 0.5, 0.9, stone, s * 3.2, 0.25, -4.75));
    scene.add(stoneBox(3.2, 0.7, 0.6, stone, s * 3.3, 0.85, -4.85));
    scene.add(stoneBox(3.4, 0.18, 0.75, stone, s * 3.2, 1.29, -4.82));
    for (let x = 1.9; x <= 4.7; x += 0.5) colliders.push({ x: s * x, z: -4.75, r: 0.45 });
  }

  // dlážděná cesta k chrámu
  const paveTex = {};
  for (const [k, t] of Object.entries(st)) { paveTex[k] = t.clone(); paveTex[k].repeat.set(3.5, 7); }
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(7, 14.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...paveTex, color: 0xc8c0b0 }));
  pave.position.set(0, 0.012, (STAIR_BOTTOM_Z - 5.4) / 2 - 0.2);
  pave.receiveShadow = true;
  scene.add(pave);
  // nízké stély podél cesty
  for (const z of [-8, -12, -16]) for (const s of [-1, 1]) {
    scene.add(stoneBox(0.8, 0.22, 0.6, stone, s * 3.9, 0.11, z));
    scene.add(stoneBox(0.55, 1.5, 0.28, stone, s * 3.9, 0.95, z));
    scene.add(stoneBox(0.7, 0.2, 0.36, stone, s * 3.9, 1.78, z));
    colliders.push({ x: s * 3.9, z, r: 0.45 });
  }

  // světlejší vápenec, aby chrám vystoupil z džungle
  const limestone = new THREE.MeshStandardMaterial({ ...stoneTextures(512, 0.57), normalScale: new THREE.Vector2(1.2, 1.2) });
  limestone.color.setRGB(2.6, 2.5, 2.35);
  const temple = buildTemple(scene, limestone, colliders);
  torches.push(...temple.torches);

  const bark = barkTextures();
  for (const t of Object.values(bark)) t.repeat.set(2, 5);
  const trunkMat = new THREE.MeshStandardMaterial(bark);
  buildJungle(scene, trunkMat, colliders, temple.ledges);

  // silné větve přes bariéry, ze kterých visí liány
  const branches = [1.2, -2.0, -10.5].map((z, i) => {
    const curve = new THREE.CatmullRomCurve3([[-6.4, 3.35, z], [-2.5, 2.95 + i * 0.05, z], [2, 3.1, z], [6.4, 3.4, z]].map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.09, 7), trunkMat);
    tube.castShadow = tube.receiveShadow = true;
    scene.add(tube);
    for (const x of [-6.4, 6.4]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.32, 8, 9), trunkMat);
      t.position.set(x, 4, z);
      t.castShadow = true;
      scene.add(t);
      colliders.push({ x, z, r: 0.35 });
    }
    // x se po křivce mění monotónně: výška větve nad daným x
    const samples = curve.getPoints(60);
    return { z, yAt: (x) => samples.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).y };
  });

  return { colliders, torches, sun, branches };
}
