import { app, BrowserWindow, ipcMain, session } from 'electron';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bindSmartSpectraIpc } from '@smartspectra/node-sdk/main';

// Read .env at runtime. Never put the key in a MAIN_VITE_ or RENDERER_VITE_ variable.
// Vite writes those into the build.
if (existsSync('.env')) process.loadEnvFile('.env');

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb, details) => {
    const url = details.requestingUrl || wc.getURL();
    const own =
      url.startsWith('file://') || (!app.isPackaged && url.startsWith('http://localhost:'));
    cb(permission === 'media' && own);
  });
  ipcMain.handle('key:get', () => process.env.SMARTSPECTRA_API_KEY ?? '');
  // The G1 recorder saves each raw session under its own name, so no attempt is ever overwritten.
  // A fake-camera plumbing run is made-up data: it goes to out/, never to evidence/.
  ipcMain.handle('session:save', (_e, json: string, madeUp: boolean) => {
    JSON.parse(json);
    const dir = madeUp ? join('out', 'made-up-sessions') : join('evidence', 'sessions');
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const file = join(dir, `${madeUp ? 'made-up-' : ''}g1-${stamp}.json`);
    writeFileSync(file, json + '\n', { flag: 'wx' });
    return file;
  });
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#0A0D10',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
    },
  });
  bindSmartSpectraIpc(win);
  // --made-up runs the recorder on a fake camera with short phases, to test the plumbing.
  const hash = process.argv.includes('--made-up') ? 'made-up' : '';
  if (process.env.ELECTRON_RENDERER_URL)
    win.loadURL(process.env.ELECTRON_RENDERER_URL + (hash ? '#' + hash : ''));
  else win.loadFile(join(__dirname, '../renderer/index.html'), { hash });
});
app.on('window-all-closed', () => app.quit());
