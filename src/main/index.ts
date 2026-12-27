import { app, BrowserWindow, ipcMain, session } from 'electron';
import { existsSync } from 'node:fs';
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
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else win.loadFile(join(__dirname, '../renderer/index.html'));
});
app.on('window-all-closed', () => app.quit());
