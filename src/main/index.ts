import { app, BrowserWindow, ipcMain, session } from "electron";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { bindSmartSpectraIpc } from "@smartspectra/node-sdk/main";

// Read .env at runtime. Never put the key in a MAIN_VITE_ or RENDERER_VITE_ variable.
// Vite writes those into the build.
if (existsSync(".env")) process.loadEnvFile(".env");

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (wc, permission, cb, details) => {
      const url = details.requestingUrl || wc.getURL();
      const own =
        url.startsWith("file://") ||
        (!app.isPackaged && url.startsWith("http://localhost:"));
      cb(permission === "media" && own);
    },
  );
  ipcMain.handle("key:get", () => process.env.SMARTSPECTRA_API_KEY ?? "");
  // The G1 recorder saves each raw session under its own name, so no attempt is ever overwritten.
  // A fake-camera plumbing run is made-up data: it goes to out/, never to evidence/.
  ipcMain.handle("session:save", (_e, json: string, madeUp: boolean) => {
    JSON.parse(json);
    const dir = madeUp
      ? join("out", "made-up-sessions")
      : join("evidence", "sessions");
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const file = join(dir, `${madeUp ? "made-up-" : ""}g1-${stamp}.json`);
    writeFileSync(file, json + "\n", { flag: "wx" });
    return file;
  });
  // Save and delete (spec section 8): one JSON file per save, in the app folder, only on request.
  const triesDir = join(app.getPath("userData"), "saved-tries");
  ipcMain.handle("try:save", (_e, json: string) => {
    JSON.parse(json);
    mkdirSync(triesDir, { recursive: true });
    const file = join(
      triesDir,
      `try-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
    );
    writeFileSync(file, json + "\n", { flag: "wx" });
    return file;
  });
  ipcMain.handle("try:deleteAll", () => {
    const n = existsSync(triesDir) ? readdirSync(triesDir).length : 0;
    rmSync(triesDir, { recursive: true, force: true });
    return n;
  });
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: "#0A0D10",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
    },
  });
  bindSmartSpectraIpc(win);
  // --recorder opens the G1 recorder. --made-up runs it on a fake camera with short phases.
  // --recorded opens the app straight into the recorded session.
  const flag = ["made-up", "recorder", "recorded"].find((f) =>
    process.argv.includes("--" + f),
  );
  const hash = flag ?? "";
  if (process.env.ELECTRON_RENDERER_URL)
    win.loadURL(process.env.ELECTRON_RENDERER_URL + (hash ? "#" + hash : ""));
  else win.loadFile(join(__dirname, "../renderer/index.html"), { hash });
});
app.on("window-all-closed", () => app.quit());
