// Capture the four ?shot= scenes at 1280x720 JPEG, each under 256 KiB, using
// Chrome's DevTools protocol. This is a local helper, not part of the playable game.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shots } from './shots-data.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const outDir = join(root, 'screenshots');
mkdirSync(outDir, { recursive: true });

const port = Number(process.env.PORT || 8088);
const debugPort = Number(process.env.DEBUG_PORT || 9223);
const chrome = process.env.CHROME || 'google-chrome';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  return response.json();
}

class Cdp {
  constructor(url) {
    this.url = url;
    this.id = 0;
    this.pending = new Map();
    this.ws = null;
  }
  async open() {
    this.ws = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }
  close() {
    if (this.ws) this.ws.close();
  }
}

async function main() {
  const server = spawn(process.execPath, ['--experimental-strip-types', 'serve.ts', '--port', String(port)], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let ready = false;
  server.stdout.on('data', (chunk) => {
    const text = chunk.toString();
    process.stdout.write(text);
    if (text.includes('game/ is on')) ready = true;
  });
  server.stderr.on('data', (chunk) => process.stderr.write(chunk));
  const start = Date.now();
  while (!ready && Date.now() - start < 8000) await wait(50);
  if (!ready) throw new Error('serve.ts did not start');

  const userData = `/tmp/bloomwick-chrome-profile-${debugPort}`;
  const browser = spawn(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--hide-scrollbars',
    '--window-size=1280,720',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userData}`,
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  browser.stderr.on('data', (chunk) => {
    const text = chunk.toString();
    if (/ERROR|Failed/.test(text)) process.stderr.write(text);
  });

  let version;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      version = await fetchJson(`http://127.0.0.1:${debugPort}/json/version`);
      break;
    } catch {
      await wait(100);
    }
  }
  if (!version) throw new Error('Chrome DevTools did not open');

  const pages = await fetchJson(`http://127.0.0.1:${debugPort}/json/list`);
  const page = pages.find((item) => item.type === 'page') || pages[0];
  const cdp = new Cdp(page.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const written = [];
  for (const shot of shots) {
    const url = `http://127.0.0.1:${port}/${shot.query}`;
    const nav = await cdp.send('Page.navigate', { url });
    if (nav.frameId) {
      // Wait for load via evaluate polling; loadEventFired can race.
    }
    let readyShot = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const result = await cdp.send('Runtime.evaluate', {
        expression: 'window.__shotReady === true',
        returnByValue: true,
      });
      if (result.result && result.result.value === true) {
        readyShot = true;
        break;
      }
      await wait(100);
    }
    if (!readyShot) throw new Error(`${shot.name} never set window.__shotReady`);
    await wait(100);
    let quality = 82;
    let bytes;
    let path;
    while (quality >= 50) {
      const shotResult = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality,
        clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 },
        captureBeyondViewport: false,
        fromSurface: true,
      });
      bytes = Buffer.from(shotResult.data, 'base64');
      if (bytes.length <= 262144) break;
      quality -= 6;
    }
    if (bytes.length > 262144) throw new Error(`${shot.name} still ${bytes.length} bytes after compression`);
    path = join(outDir, shot.name);
    writeFileSync(path, bytes);
    written.push({ name: shot.name, bytes: bytes.length, quality });
    console.log(`wrote ${path} (${bytes.length} bytes, q=${quality})`);
  }

  cdp.close();
  browser.kill('SIGTERM');
  server.kill('SIGTERM');
  console.log(JSON.stringify(written, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
