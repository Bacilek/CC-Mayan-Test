// Použití: node tools/shots.mjs <číslo kola>
// Screenshoty z 5 stálých míst + FPS + test sekání a průchodu. Chrome v okně (GPU).
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const round = process.argv[2] || '0';
const out = `shots/kolo-${round}`;
mkdirSync(out, { recursive: true });

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--disable-backgrounding-occluded-windows'] });
const page = await browser.newPage({ viewport: { width: 1536, height: 790 }, deviceScaleFactor: 1.25 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:5199/');
await page.waitForFunction(() => window.game?.stats.fps > 0, null, { timeout: 60000 });
await page.addStyleTag({ content: '#help{display:none}' });

const SPOTS = {
  '1-start': [0, 3.4, 0, -0.05],
  '2-bariera': [0.2, 2.5, 0, -0.1],
  '3-pochoden': [-0.7, 0.4, 0.95, 0.05],
  '4-kamen': [-2.9, -3.2, 0.1, -0.15],
  '5-prehled': [3.6, 4.4, 0.75, -0.12],
  '8-cesta': [0, -6.5, 0, 0.12],
  '9-pata': [3.5, -14, 0.2, 0.25],
  '10-vrchol': [0.5, -27.6, 0.1, 0.1],
  '11-vyhled': [2.5, -27.5, 3.4, -0.15],
  '12-reliefy': [5, -19.3, 0.15, 0.02],
};
const place = ([x, z, yaw, pitch]) => page.evaluate(([x, z, yaw, pitch]) => Object.assign(window.game.player, { x, z, yaw, pitch }), [x, z, yaw, pitch]);

const report = { gpu: await page.evaluate(() => window.game.gpuName), software: await page.evaluate(() => window.game.software), spots: {} };
await page.evaluate(() => window.game.setScale(window.game.GFX.renderScale));
await page.waitForTimeout(3000);
for (const [name, spot] of Object.entries(SPOTS)) {
  await place(spot);
  await page.waitForTimeout(2500);
  report.spots[name] = await page.evaluate(() => ({ ...window.game.stats, scale: document.getElementById('hud').textContent.match(/(\d+) %/)?.[1] }));
  await page.screenshot({ path: `${out}/${name}.jpg`, quality: 82 });
}

// test sekání: před bariérou chvíli sekat a jít vpřed
await place([0, 2.6, 0, -0.1]);
await page.keyboard.down('KeyW');
await page.waitForTimeout(1500);
const beforeZ = await page.evaluate(() => window.game.player.z);
// měření časů snímků přímo ve stránce (bez screenshotů)
await page.evaluate(() => {
  const times = (window.frameTimes = []);
  let last = performance.now();
  const tick = (t) => { times.push(t - last); last = t; if (window.frameTimes === times) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
for (let i = 0; i < 24; i++) {
  await page.evaluate((i) => { window.game.player.pitch = [-0.05, -0.35, -0.15, -0.5][(i >> 1) % 4]; window.game.machete.swing(); }, i);
  await page.waitForTimeout(600);
}
const times = await page.evaluate(() => { const t = window.frameTimes.slice(1); window.frameTimes = null; return t.sort((a, b) => a - b); });
const chopFrames = { avgFps: 1000 / (times.reduce((a, b) => a + b, 0) / times.length), p99ms: times[Math.floor(times.length * 0.99)], maxMs: times.at(-1) };
await page.keyboard.up('KeyW');
report.chop = await page.evaluate(() => ({ z: window.game.player.z, hits: window.game.machete.hits }));
report.chop.blockedAtZ = beforeZ;
Object.assign(report.chop, chopFrames);
await page.evaluate(() => Object.assign(window.game.player, { x: 0, z: 2.8, yaw: 0, pitch: -0.15 }));
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/7-po-seku.jpg`, quality: 82 });
// záběr uprostřed seku (po měření)
await page.evaluate(() => { window.game.veg.reset(); Object.assign(window.game.player, { x: 0, z: 2.1, pitch: -0.15 }); });
await page.waitForTimeout(500);
await page.evaluate(() => window.game.machete.swing());
await page.waitForTimeout(230);
await page.screenshot({ path: `${out}/6-sek.jpg`, quality: 82 });
await page.evaluate(() => { Object.assign(window.game.player, { x: 0, z: -17, y: 0, yaw: 0, pitch: 0.2 }); });
await page.keyboard.down('KeyW');
await page.waitForTimeout(6000);
await page.keyboard.up('KeyW');
report.climb = await page.evaluate(() => ({ z: +window.game.player.z.toFixed(1), y: +window.game.player.y.toFixed(1) }));
report.canvas = await page.evaluate(() => { const c = document.querySelector('canvas'); return { css: [c.clientWidth, c.clientHeight], window: [innerWidth, innerHeight], render: [c.width, c.height] }; });
report.errors = [...new Set(errors)].slice(0, 10);

writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
// přehledová dlaždice: jeden malý obrázek místo sedmi velkých (šetří tokeny při kontrole)
const sheet = await browser.newPage({ viewport: { width: 1200, height: 100 } });
const names = [...Object.keys(SPOTS), '6-sek', '7-po-seku'];
names.sort((a, b) => parseInt(a) - parseInt(b));
await sheet.setContent('<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;background:#000;color:#fff;font:14px sans-serif">' +
  names.map((n) => `<figure style="margin:0;position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${readFileSync(`${out}/${n}.jpg`, 'base64')}"><figcaption style="position:absolute;right:4px;bottom:2px">${n}</figcaption></figure>`).join(''));
await sheet.screenshot({ path: `${out}/prehled.jpg`, quality: 80, fullPage: true });
await browser.close();
await server.close();
