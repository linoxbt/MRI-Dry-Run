// Drives the built app with Playwright for the proofs that need the real window.
// Usage: npx electron-vite build && node scripts/ui-proof.cjs <u3|p1|p3|p4>
//   u3  plays the recorded session from the first screen to the compare screen with keys only
//   p1  counts camera requests before and after the consent button (fake camera)
//   p3  does a recorded try, presses Save, then lists every file in the app folder
//   p4  does a recorded try, presses Save, then Delete everything (twice: it asks), then counts saved files
//   b1  presses Esc while the camera is starting, then checks no camera is left running (fake camera)
//   sec tries to send the window to another page and to open a new window
//   perm asks for the camera and the microphone with the app's own permission rules in charge (fake camera)
// On Linux without a screen, run it under xvfb-run.
const { _electron } = require('playwright');
const { readdirSync, statSync } = require('node:fs');
const { join } = require('node:path');

const mode = process.argv[2];
const VIDEO = /\.(mp4|webm|mov|m4v|mkv|avi|ogv|3gp|h264|y4m)$/i;
const log = (s) => console.log(s);

function walk(dir) {
  let out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    let st;
    try {
      st = statSync(p);
    } catch {
      continue; // a lock file can vanish while we look
    }
    out = st.isDirectory() ? out.concat(walk(p)) : out.concat(p);
  }
  return out;
}

async function launch(extra = []) {
  const app = await _electron.launch({
    executablePath: require('electron'),
    args: ['out/main/index.js', '--no-sandbox', ...extra],
  });
  const w = await app.firstWindow();
  w.on('pageerror', (e) => log(`page error: ${e.message}`));
  await w.waitForSelector('#say');
  return { app, w };
}

const say = (w) => w.textContent('#say');

// From the ready screen: start the scan with Space and wait for the result words.
async function scanWithSpace(w) {
  await w.keyboard.press('Space');
  await w.waitForFunction(
    () => /^(Sharp|Some blur|Ruined)\.|doesn.t count/.test(document.getElementById('say').textContent),
    null,
    { timeout: 60000 },
  );
  return say(w);
}

async function recordedTry(w, keysOnly) {
  if (keysOnly) {
    await w.keyboard.press('Tab'); // Start -> Play a recorded session
    await w.keyboard.press('Enter');
  } else await w.click('button:has-text("Play a recorded session")');
  await w.waitForSelector('#startScan', { timeout: 90000 }); // warm-up learns the breath
}

(async () => {
  if (mode === 'u3') {
    const { app, w } = await launch();
    let mouse = 0;
    await w.exposeFunction('__mouse', () => mouse++);
    await w.evaluate(() =>
      ['mousedown', 'click'].forEach((t) =>
        document.addEventListener(t, (e) => e.isTrusted && e.detail > 0 && window.__mouse(), true),
      ),
    );
    await recordedTry(w, true);
    log('ready screen reached with Tab and Enter');
    log(`try 1 (Breathing run 1, Space): ${await scanWithSpace(w)}`);
    await w.keyboard.press('Enter'); // Try again has focus
    await w.waitForSelector('#startScan');
    await w.keyboard.press('Shift+Tab'); // the last recorded try, Hold 3
    const picked = await w.evaluate(() => document.activeElement.textContent);
    await w.keyboard.press('Enter');
    log(`picked with Shift+Tab and Enter: ${picked}`);
    log(`try 2 (${picked}, Space): ${await scanWithSpace(w)}`);
    await w.keyboard.press('Tab'); // Try again -> Compare tries
    const next = await w.evaluate(() => document.activeElement.textContent);
    await w.keyboard.press('Enter');
    const shown = await w.isVisible('#compareWrap');
    log(`pressed Enter on: ${next}`);
    log(`compare screen shown: ${shown}`);
    log(`left: ${await w.textContent('#wordsA')} | right: ${await w.textContent('#wordsB')}`);
    log(`mouse clicks seen by the page: ${mouse}`);
    await app.close();
    const ok = shown && mouse === 0;
    log(`RESULT: ${ok ? 'recorded session to compare screen with keys only' : 'did not reach compare with keys only'}`);
    process.exit(ok ? 0 : 1);
  }

  if (mode === 'p1') {
    const { app, w } = await launch(['--use-fake-device-for-media-stream=fps=30', '--use-fake-ui-for-media-stream']);
    // Count every camera request the page makes, then load the app again so the counter is in place first.
    await w.addInitScript(() => {
      window.__cam = 0;
      const md = navigator.mediaDevices;
      const gum = md.getUserMedia.bind(md);
      md.getUserMedia = (c) => {
        window.__cam++;
        return gum(c);
      };
    });
    await w.reload();
    await w.waitForSelector('#controls button');
    await w.waitForTimeout(5000);
    const onWelcome = await w.evaluate(() => window.__cam);
    await w.click('#controls button:has-text("Start")');
    await w.waitForSelector('#agree');
    await w.waitForTimeout(5000);
    const onConsent = await w.evaluate(() => window.__cam);
    const disabled = await w.$eval('#camOn', (b) => b.disabled);
    await w.check('#agree');
    await w.click('#camOn');
    await w.waitForFunction(() => window.__cam > 0, null, { timeout: 30000 }).catch(() => {});
    const after = await w.evaluate(() => window.__cam);
    await app.close();
    log(`camera requests on the first screen after 5 s: ${onWelcome}`);
    log(`camera requests on the consent screen after 5 s: ${onConsent}`);
    log(`"Turn on the camera" disabled until the box is ticked: ${disabled}`);
    log(`camera requests after ticking the box and pressing the button: ${after}`);
    const ok = onWelcome === 0 && onConsent === 0 && disabled && after > 0;
    log(`RESULT: ${onWelcome + onConsent} camera requests before consent, ${after} after`);
    process.exit(ok ? 0 : 1);
  }

  if (mode === 'p3' || mode === 'p4') {
    const { app, w } = await launch();
    const dir = await app.evaluate(({ app: a }) => a.getPath('userData'));
    await recordedTry(w, false);
    log(`try: ${await scanWithSpace(w)}`);
    await w.click('#controls button:has-text("Save this")');
    await w.waitForFunction(() => /Saved in the app folder/.test(document.getElementById('sub').textContent));
    log(await w.textContent('#sub'));
    const saved = join(dir, 'saved-tries');
    if (mode === 'p3') {
      const files = walk(dir);
      const video = files.filter((f) => VIDEO.test(f));
      log(`app folder: ${dir}`);
      log(`files in the app folder: ${files.length}`);
      for (const f of files.filter((f) => f.startsWith(saved))) log(`  saved try: ${f.slice(dir.length + 1)}`);
      for (const f of video) log(`  VIDEO: ${f}`);
      const repoVideo = walk('evidence').filter((f) => VIDEO.test(f));
      log(`video files in evidence/: ${repoVideo.length}`);
      await app.close();
      log(`RESULT: ${video.length} video files in the app folder after a full run (${files.length} files checked)`);
      process.exit(video.length === 0 && repoVideo.length === 0 ? 0 : 1);
    }
    const before = walk(saved).length;
    // Delete everything asks twice. An instant second press (a double click) must not delete.
    await w.click('#controls button:has-text("Delete everything")');
    await w.click('#controls button:has-text("Press again to delete")');
    await w.waitForTimeout(300);
    const afterDouble = walk(saved).length;
    log(`saved files after a double click on Delete everything: ${afterDouble}`);
    await w.waitForTimeout(700); // a person reads the question, then presses again
    await w.click('#controls button:has-text("Press again to delete")');
    await w.waitForFunction(() => /Deleted \d+ saved file/.test(document.getElementById('sub').textContent));
    log(await w.textContent('#sub'));
    let left = 0;
    try {
      left = walk(saved).length;
    } catch {
      left = 0; // the folder itself is gone
    }
    await app.close();
    log(`saved files before Delete everything: ${before}`);
    log(`saved files after: ${left}`);
    log(`RESULT: ${left} files left after Delete everything (${before} before)`);
    process.exit(before > 0 && afterDouble === before && left === 0 ? 0 : 1);
  }

  if (mode === 'b1') {
    const { app, w } = await launch(['--use-fake-device-for-media-stream=fps=30', '--use-fake-ui-for-media-stream']);
    // Keep every camera stream the page gets, so we can see if one is still running later.
    await w.addInitScript(() => {
      window.__streams = [];
      const md = navigator.mediaDevices;
      const gum = md.getUserMedia.bind(md);
      md.getUserMedia = async (c) => {
        const s = await gum(c);
        window.__streams.push(s);
        return s;
      };
    });
    await w.reload();
    let ok = true;
    for (const wait of [0, 300, 1500]) {
      await w.waitForSelector('#controls button:has-text("Start")');
      await w.click('#controls button:has-text("Start")');
      await w.check('#agree');
      await w.click('#camOn');
      await w.waitForTimeout(wait);
      await w.keyboard.press('Escape');
      await w.waitForTimeout(6000); // long enough for a late camera or a late SDK start
      const r = await w.evaluate(() => ({
        live: window.__streams.flatMap((s) => s.getTracks()).filter((t) => t.readyState === 'live').length,
        asked: window.__streams.length,
        status: document.getElementById('status').textContent,
        say: document.getElementById('say').textContent,
      }));
      log(`Esc ${wait} ms after "Turn on the camera": ${r.live} camera tracks still live (${r.asked} streams so far), header "${r.status}", screen "${r.say}"`);
      if (r.live !== 0 || !/stopped$/.test(r.status) || !/^Practise/.test(r.say)) ok = false;
    }
    await app.close();
    log(`RESULT: ${ok ? '0 cameras left running after Esc during start-up' : 'a camera or the SDK kept running after Esc'}`);
    process.exit(ok ? 0 : 1);
  }

  if (mode === 'sec') {
    const { app, w } = await launch();
    const start = w.url();
    await w.evaluate(() => {
      location.href = 'https://example.com/';
    });
    await w.waitForTimeout(3000);
    const after = w.url();
    const opened = await w.evaluate(() => window.open('https://example.com/') === null);
    const windows = app.windows().length;
    const key = await w.evaluate(() => window.dryrun.apiKey().then((k) => typeof k));
    await app.close();
    log(`page before: ${start.split('#')[0].split('/').slice(-3).join('/')}`);
    log(`page after trying to go to another site: ${after.split('#')[0].split('/').slice(-3).join('/')}`);
    log(`window.open refused: ${opened}, windows open: ${windows}`);
    log(`the app page can still use its bridge: ${key === 'string'}`);
    const ok = after.split('#')[0] === start.split('#')[0] && opened && windows === 1 && key === 'string';
    log(`RESULT: ${ok ? 'the window stays on the app page' : 'the window left the app page'}`);
    process.exit(ok ? 0 : 1);
  }

  if (mode === 'perm') {
    // No --use-fake-ui-for-media-stream here: that flag grants everything and skips the app's rules.
    const { app, w } = await launch(['--use-fake-device-for-media-stream=fps=30']);
    const ask = (c) =>
      w.evaluate(
        (c) =>
          navigator.mediaDevices.getUserMedia(c).then(
            (s) => (s.getTracks().forEach((t) => t.stop()), 'allowed'),
            (e) => `refused (${e.name})`,
          ),
        c,
      );
    const cam = await ask({ video: true });
    const mic = await ask({ audio: true });
    const both = await ask({ video: true, audio: true });
    // The real path: consent, then the app starts the camera through the SDK.
    await w.click('#controls button:has-text("Start")');
    await w.check('#agree');
    await w.click('#camOn');
    const stream = await w
      .waitForFunction(() => document.getElementById('cam').srcObject !== null, null, { timeout: 30000 })
      .then(() => true, () => false);
    await w.keyboard.press('Escape');
    await app.close();
    log(`camera alone: ${cam}`);
    log(`microphone alone: ${mic}`);
    log(`camera and microphone together: ${both}`);
    log(`camera reached the app after consent: ${stream}`);
    const ok = cam === 'allowed' && mic.startsWith('refused') && both.startsWith('refused') && stream;
    log(`RESULT: ${ok ? 'camera allowed, microphone refused' : 'permission rules did not behave as intended'}`);
    process.exit(ok ? 0 : 1);
  }

  console.error('Usage: node scripts/ui-proof.cjs <u3|p1|p3|p4|b1|sec|perm>');
  process.exit(2);
})().catch((e) => {
  console.error(`FAILED: ${e.message}`);
  process.exit(1);
});
