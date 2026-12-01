// Take the entry's screenshots: serve game/, open every scene in shots.json in headless Chromium at
// 1280x800, wait for the game to set window.__shotReady, and save a JPEG under screenshots/ that
// fits the 256 KiB cap (lowering quality only if it must). Fails on any console or page error.
//   node tools/shoot.mjs [outDir]       (needs Playwright; set PLAYWRIGHT_DIR to its node_modules)
import http from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(process.env.PLAYWRIGHT_DIR ?? join(process.env.HOME, '.makefun/tools/node_modules'), 'x.js'));
const { chromium } = require('playwright');
const root = resolve(here, 'game');
const out = resolve(process.argv[2] ?? join(here, 'screenshots'));
const shots = JSON.parse(await readFile(join(here, 'shots.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

const server = http.createServer(async (req, res) => {
  try {
    let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!file.startsWith(root)) throw new Error('outside');
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const exe = process.env.MKFN_CHROME;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
await mkdir(out, { recursive: true });
let failed = false;
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') { failed = true; console.error(`${s.name} console: ${m.text()}`); } });
  page.on('pageerror', (e) => { failed = true; console.error(`${s.name} pageerror: ${e.message}`); });
  const t0 = Date.now();
  await page.goto(base + s.query);
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
  let quality = 92;
  let buf;
  do {
    buf = await page.screenshot({ type: 'jpeg', quality });
    quality -= 4;
  } while (buf.length > 255 * 1024 && quality > 40);
  await writeFile(join(out, s.name), buf);
  console.log(`${s.name}: ${(buf.length / 1024).toFixed(0)} KiB q${quality + 4} in ${Date.now() - t0} ms`);
  await page.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
