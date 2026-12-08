import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHOP, PLAYER, GFX, WORLD } from './config.js';
import { buildEnvironment } from './environment.js';
import { buildTorches } from './torches.js';
import { Vegetation, windUniform } from './vegetation.js';
import { Machete } from './machete.js';
import { installFog, SUN_DIR } from './fog.js';
import { heightAt } from './temple.js';

installFog();
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.info.autoReset = false;
document.body.appendChild(renderer.domElement);

const gl = renderer.getContext();
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
const gpuName = gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
const software = /swiftshader|llvmpipe|software|basic render/i.test(gpuName);
console.log('WebGL renderer:', gpuName);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 200);
camera.rotation.order = 'YXZ';
scene.add(camera);

const env = buildEnvironment(scene);
const updateTorches = buildTorches(scene, env.torches);
const veg = new Vegetation(scene, env);

// zvuk seku syntetizovaný ve WebAudio
let audio, noise, lastSound = 0;
function thud(stem) {
  if (!audio || audio.currentTime - lastSound < 0.035) return;
  lastSound = audio.currentTime;
  const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  src.buffer = noise;
  f.type = stem ? 'lowpass' : 'bandpass';
  f.frequency.value = stem ? 700 : 2200 + Math.random() * 1500;
  g.gain.setValueAtTime(stem ? 0.9 : 0.22, lastSound);
  g.gain.exponentialRampToValueAtTime(0.001, lastSound + (stem ? 0.14 : 0.09));
  src.connect(f).connect(g).connect(audio.destination);
  src.start();
}
function whoosh() {
  if (!audio) return;
  const t = audio.currentTime;
  const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  src.buffer = noise;
  f.type = 'bandpass'; f.Q.value = 1.8;
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + 0.06);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.18);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
  src.connect(f).connect(g).connect(audio.destination);
  src.start();
}
let shake = 0, kick = 0;
const machete = new Machete(camera, veg, (item) => {
  thud(item.kind === 3);
  shake = Math.min(0.012, shake + (item.kind === 3 ? 0.008 : 0.001));
}, () => { whoosh(); kick = machete.index ? -1 : 1; });

// --- ovládání ---
const keys = {};
const player = { x: 0, z: 3.4, yaw: 0, pitch: -0.05, bob: 0, y: 0 };
const locked = () => document.pointerLockElement === renderer.domElement;
function start() {
  if (!audio) {
    audio = new AudioContext();
    noise = audio.createBuffer(1, audio.sampleRate * 0.2, audio.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  renderer.domElement.requestPointerLock();
}
document.getElementById('help').addEventListener('click', start);
renderer.domElement.addEventListener('click', () => { if (!locked()) start(); });
document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('locked', locked());
  for (const k in keys) keys[k] = false;
});
document.addEventListener('mousemove', (e) => {
  if (!locked()) return;
  player.yaw -= e.movementX * PLAYER.mouseSens;
  player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * PLAYER.mouseSens, -1.4, 1.4);
});
let mouseDown = false, debug = false;
document.addEventListener('mousedown', (e) => { if (locked() && e.button === 0) { mouseDown = true; machete.swing(); } });
document.addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; });
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR') veg.reset();
  if (e.code === 'KeyF') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }
  if (e.code === 'F1') { e.preventDefault(); debug = !debug; }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

// --- pohyb a kolize ---
function canStand(x, z, dx, dz) {
  if (x < WORLD.minX || x > WORLD.maxX || z < WORLD.minZ || z > WORLD.maxZ) return false;
  const floor = heightAt(x, z);
  if (Math.abs(floor - heightAt(player.x, player.z)) > 0.45) return false; // zeď nebo hrana
  for (const c of env.colliders) {
    if (c.r !== undefined) { if (floor < 3 && Math.hypot(x - c.x, z - c.z) < c.r + 0.15) return false; }
    else if (Math.abs(floor - c.y) < 1 && Math.abs(x - c.x) < c.hw + 0.2 && Math.abs(z - c.z) < c.hd + 0.2) return false;
  }
  return floor > 0.5 || veg.density(x, z, PLAYER.radius, dx, dz) < PLAYER.blockDensity;
}
let blocked = false, density = 0;
function move(dt) {
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  blocked = false;
  density = veg.density(player.x, player.z, PLAYER.radius);
  if (!f && !s) return false;
  const len = Math.hypot(f, s);
  const slow = 1 - 0.6 * Math.min(1, density / PLAYER.blockDensity);
  const v = (keys.ShiftLeft ? PLAYER.runSpeed : PLAYER.speed) * slow * dt / len;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const dx = (-sin * f + cos * s) * v, dz = (-cos * f - sin * s) * v;
  // podkroky: žádné proskočení stěny při propadu FPS
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05));
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
    if (canStand(player.x + dx / n, player.z, ux, uz)) player.x += dx / n; else blocked = true;
    if (canStand(player.x, player.z + dz / n, ux, uz)) player.z += dz / n; else blocked = true;
  }
  player.bob += v * 4.5;
  return true;
}

// --- post-processing ---
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: GFX.msaa });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), GFX.bloom.strength, GFX.bloom.radius, GFX.bloom.threshold);
composer.addPass(bloom);
composer.addPass(new OutputPass());

let scale = GFX.renderScale;
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const pr = Math.min(devicePixelRatio, 1) * scale;
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(pr);
  composer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

// --- smyčka ---
const hud = document.getElementById('hud');
const timer = new THREE.Timer();
timer.connect(document);
const stats = { fps: 0, calls: 0, triangles: 0 };
let frames = 0, acc = 0, time = 0, goodTime = 0, slowWindows = 0;

function frame(dt) {
  time += dt;
  windUniform.value = time;
  const moving = move(dt);
  player.y += (heightAt(player.x, player.z) - player.y) * Math.min(1, dt * 14);
  kick *= Math.exp(-9 * dt);
  // stínová kamera jde s hráčem po celých metrech, aby se stíny nechvěly
  env.sun.target.position.set(Math.round(player.x), 0, Math.round(player.z) - 6);
  env.sun.position.copy(SUN_DIR).multiplyScalar(30).add(env.sun.target.position);
  shake *= Math.exp(-14 * dt);
  camera.position.set(player.x, player.y + PLAYER.height + (moving ? Math.sin(player.bob) * 0.025 : 0), player.z);
  camera.rotation.set(player.pitch + (Math.random() - 0.5) * shake, player.yaw + (Math.random() - 0.5) * shake, kick * 0.018);
  camera.updateMatrixWorld();
  if (mouseDown && machete.phase === 'idle') machete.swing();
  machete.update(dt, moving);
  veg.update(dt);
  updateTorches(time, camera.position);
  renderer.info.reset();
  composer.render(dt);
}

renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(0.05, timer.getDelta());
  frame(dt);
  frames++;
  acc += timer.getDelta();
  if (acc < 0.5) return;
  stats.fps = frames / acc;
  stats.calls = renderer.info.render.calls;
  stats.triangles = renderer.info.render.triangles;
  frames = 0; acc = 0;
  if (GFX.autoScale && time > 4) {
    // jednorázový zásek rozlišení nesníží, až trvalý
    slowWindows = stats.fps < 55 ? slowWindows + 1 : 0;
    if (slowWindows >= 3 && scale > GFX.minRenderScale) { scale = Math.max(GFX.minRenderScale, scale - 0.05); goodTime = 0; slowWindows = 0; resize(); }
    else if (stats.fps > 58.5 && scale < GFX.renderScale) { if ((goodTime += 0.5) > 4) { scale = Math.min(GFX.renderScale, scale + 0.05); goodTime = 0; resize(); } }
    else goodTime = 0;
  }
  hud.textContent = `${stats.fps.toFixed(0)} FPS${software ? ' (SOFTWARE RENDERER – neplatné)' : ''}  ·  rozlišení ${(scale * 100).toFixed(0)} %`
    + (blocked ? '\nHoustí tě nepustí – prosekej se' : '')
    + (debug ? `\n${gpuName}\ndraw calls ${stats.calls}  trojúhelníky ${(stats.triangles / 1000).toFixed(0)}k\npozice ${player.x.toFixed(1)} ${player.z.toFixed(1)}  hustota ${density.toFixed(1)}/${PLAYER.blockDensity}  zásahy ${machete.hits}\ndosah ${CHOP.reach} m` : '');
});

// rozhraní pro automatické testy a screenshoty
window.game = { player, machete, veg, stats, gpuName, software, keys, GFX, setScale(s) { scale = s; GFX.autoScale = false; resize(); } };
