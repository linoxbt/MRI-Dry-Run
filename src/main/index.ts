import { app, BrowserWindow, ipcMain, session, shell } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bindSmartSpectraIpc } from '@smartspectra/node-sdk/main';

// Read .env at runtime. Never put the key in a MAIN_VITE_ or RENDERER_VITE_ variable.
// Vite writes those into the build. The project folder, found from this built file (out/main),
// not from wherever the app was started.
const root = join(__dirname, '..', '..');
const envFile = join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

// --recorder opens the G1 recorder. --made-up runs it on a fake camera with short phases.
// --recorded opens the app straight into the recorded session.
const flag = ['made-up', 'recorder', 'recorded'].find((f) => process.argv.includes('--' + f));
if (flag === 'made-up') {
  // Made-up data must never come from the real camera.
  app.commandLine.appendSwitch('use-fake-device-for-media-stream');
  app.commandLine.appendSwitch('use-fake-ui-for-media-stream');
}

// The app's own page: the dev server in development, the built file otherwise.
const pageUrl = () =>
  process.env.ELECTRON_RENDERER_URL ??
  pathToFileURL(join(__dirname, '../renderer/index.html')).href;
const bare = (url: string) => {
  const u = new URL(url);
  u.hash = '';
  return u.href;
};
const isOwnPage = (url: string) => {
  try {
    return bare(url) === bare(pageUrl());
  } catch {
    return false;
  }
};
// Only the app's own page may use the bridge: the key and the files stay out of any other page.
const fromOwnPage = (e: IpcMainInvokeEvent) => {
  if (!isOwnPage(e.senderFrame?.url ?? '')) throw new Error('Refused: not the app page.');
};

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb, details) => {
    const url = details.requestingUrl || wc.getURL();
    // The camera only, never the microphone, and only for the app's own page.
    const types = (details as { mediaTypes?: string[] }).mediaTypes ?? [];
    cb(permission === 'media' && isOwnPage(url) && types.length > 0 && types.every((t) => t === 'video'));
  });
  ipcMain.handle('key:get', (e) => {
    fromOwnPage(e);
    return process.env.SMARTSPECTRA_API_KEY ?? '';
  });
  // The G1 recorder saves each raw session under its own name, so no attempt is ever overwritten.
  // A fake-camera plumbing run is made-up data: it goes to out/, never to evidence/.
  // Only the recorder needs this, so the app never has a way to write into evidence/.
  if (flag === 'recorder' || flag === 'made-up') {
    ipcMain.handle('session:save', (e, json: string, madeUp: boolean) => {
      fromOwnPage(e);
      JSON.parse(json);
      const dir = madeUp ? join(root, 'out', 'made-up-sessions') : join(root, 'evidence', 'sessions');
      mkdirSync(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const file = join(dir, `${madeUp ? 'made-up-' : ''}g1-${stamp}.json`);
      writeFileSync(file, json + '\n', { flag: 'wx' });
      return file;
    });
  }
  // Save and delete (spec section 8): one JSON file per save, in the app folder, only on request.
  const triesDir = join(app.getPath('userData'), 'saved-tries');
  ipcMain.handle('try:save', (e, json: string) => {
    fromOwnPage(e);
    JSON.parse(json);
    mkdirSync(triesDir, { recursive: true });
    const file = join(triesDir, `try-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(file, json + '\n', { flag: 'wx' });
    return file;
  });
  ipcMain.handle('try:deleteAll', (e) => {
    fromOwnPage(e);
    const n = existsSync(triesDir) ? readdirSync(triesDir).length : 0;
    rmSync(triesDir, { recursive: true, force: true });
    return n;
  });
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#0a1b24', // the page's --bg, so the window does not flash another colour
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
    },
  });
  bindSmartSpectraIpc(win);
  // The window only ever shows the app's page. A dropped link or file would otherwise load
  // with the preload, and could ask for the key. Web links open in the normal browser.
  win.webContents.on('will-navigate', (e, url) => {
    if (!isOwnPage(url)) e.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  const hash = flag ?? '';
  if (process.env.ELECTRON_RENDERER_URL)
    win.loadURL(process.env.ELECTRON_RENDERER_URL + (hash ? '#' + hash : ''));
  else win.loadFile(join(__dirname, '../renderer/index.html'), { hash });
});
app.on('window-all-closed', () => app.quit());
