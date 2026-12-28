# Setup

The README has the four-line run block. This page has the rest.

## What you need

| Item | Requirement |
| --- | --- |
| Computer | Windows x64, Apple Silicon Mac, or Linux x64 with glibc 2.35 or newer. Intel Macs are not supported by the SDK. |
| Node.js | 22.12 or newer, or 24. Vitest 5 needs this. The SDK itself needs 20. |
| Webcam | 30 frames a second. Below about 25 the readings suffer. Stand it on a table, not in your hand. |
| Presage API key | From [physiology.presagetech.com](https://physiology.presagetech.com). Nothing runs live without one, and there is no offline mode. |
| Disk | About 600 MB for `node_modules`. The SDK downloads its engine for every platform. Electron downloads its own binary the first time you run the app. |

No key? You can still try the app. Choose **Play a recorded session** on the first screen. It replays a real recording of the author's breathing and is labelled RECORDED SESSION, NOT LIVE the whole time. Skip the key steps below.

## Install and run

```bash
git clone https://github.com/linoxbt/mri-dry-run && cd mri-dry-run
```

```bash
npm install
```

```bash
cp .env.example .env
```

Open `.env` and put your key after `SMARTSPECTRA_API_KEY=`. The app reads it at runtime from the main process. Keep it out of code, commits, screenshots and any `VITE_` variable, because Vite writes those into the build.

```bash
npm run dev
```

The first start downloads Electron, so give it a minute.

## Before you press Start

- Sit at a table, about an arm's length or more from the camera.
- Wear a plain, light top. Dark or striped clothing is harder for the SDK to read.
- Put a lamp in front of you, not behind you.
- Your face and upper chest must be in the picture. Your waist too, if you can.
- Do not talk during a try. Talking ends it.

## Using the app

1. **Start**, then read the consent screen. The camera stays off until you tick the box and press **Turn on the camera**.
2. The app tells you how to sit until it can see you for 3 seconds.
3. Breathe normally for about 35 seconds while it learns the size of your breath.
4. Choose a hold of 10, 15 or 20 seconds and press **Space**.
5. Follow the voice: breathe in, breathe out, hold. The picture is collected while you hold. If you breathe, it smears.
6. Rest at least 20 seconds, then try again. After two tries, **Compare tries** shows the first beside the latest.

Keys: **Space** starts a scan, **Esc** stops it, **Tab** moves between buttons. Scanner noise starts at 30% volume, and the mute button and volume slider are on screen before it plays.

## What the screens mean

| You see | It means |
| --- | --- |
| Sharp | The picture scored 0.80 or more against the clean picture. |
| Some blur | Between 0.55 and 0.80. |
| Ruined | Below 0.55. |
| I couldn't see your chest, so this try doesn't count. | No breathing signal arrived for more than 1.5 seconds, or the camera view was bad for more than 1.5 seconds. The app never guesses. |
| I saw you talking, so this try doesn't count. | SmartSpectra reported talking during the hold. Talking moves the chest. |
| Talking checks are off. | Your SmartSpectra plan does not include talking detection (error 13). The app started again with breathing only. |

The picture is invented. It is not a scan of you. One normal breath moves it 8 pixels, for illustration.

## Saving and deleting

Nothing is saved unless you press **Save this**. A save is one JSON file with the breathing line, times and picture score, in a `saved-tries` folder inside the app's data folder:

| System | Folder |
| --- | --- |
| Windows | `%APPDATA%\mri-dry-run\saved-tries` |
| macOS | `~/Library/Application Support/mri-dry-run/saved-tries` |
| Linux | `~/.config/mri-dry-run/saved-tries` |

**Delete everything** asks twice: press it, then press **Press again to delete** within 5 seconds. It removes that folder and clears the tries in memory. The app never writes camera video to disk.

Compare shows tries from one kind of source. Starting a live session clears recorded tries from memory, and the other way round. Each saved try says whether it was live or from the recorded session.

## SDK errors

| Error | Meaning | What to do |
| --- | --- | --- |
| 2 | The key was not accepted | Check the key in `.env`. |
| 4 | Credits have run out | Check your plan in the Presage portal. |
| 5 or 6 | No connection, or the service is not answering | The SDK needs the internet to check the key. Try again in a minute. |
| 7 | No camera, or another app has it | Close other camera apps. |
| 13 | Your plan does not allow talking detection | Nothing. The app starts again with breathing only and says talking checks are off. |
| 14 | The frame rate stayed too low | Add light, close other apps, use a 30 fps camera. |

## The web page

https://mri-dry-run.netlify.app opens on a landing page (`src/renderer/landing.html`) that explains the app, has a hands-on picture demo and links to the player. The demo rebuilds the invented picture with the app's own scan maths from a simulated chest movement, and says so on the page. The player at `app.html` plays the recorded session in a browser. It is the same screens, built with `npm run build:web` (`vite.web.config.ts`, then `scripts/web-pages.mjs` names the two pages). The web build has no SmartSpectra SDK and no API key: `signal.web.ts` stands in for the SDK bridge, so the page offers only "Play a recorded session". It stores nothing, so Save and Delete everything are left out.

To update it, build and upload only the built files. Do not run a Netlify deploy from the repo folder, because it uploads that folder and `.env` holds your key.

```bash
npm run build:web
```

Then copy `dist-web` into an empty folder as `site`, add a `netlify.toml` there with `publish = "site"`, a build command that does nothing (`echo prebuilt`) and the `[[headers]]` blocks from the repo's `netlify.toml`, and deploy from that folder. A deploy straight from git also works, because the repo's `netlify.toml` runs `npm run build:web`, but it has no video file.

`scripts/web-pages.mjs` copies in what the landing page links to: the post's images from `post/`, and the demo's poster and captions from `web/demo/`. Video files stay out of the repo, so the build includes the narrated demo only when `web/demo/mri-dry-run-demo.mp4` is on your computer, and it prints whether it did. Without the video the landing page says where the video plays instead of showing an empty player.

The landing page's proof board is built from `scorecard.json` and `evidence/manifest.json`, the same files as the README, so the two always match after a rebuild.

## Checks and proofs

```bash
npm run check
```

That runs the type check, the tests, the plain-writing check and a check that the README matches the evidence.

Every row of the README scorecard links to a raw output file in `evidence/`, made by `npm run evidence -- <ID> "<command>"`. The proofs that drive the real window use Playwright:

```bash
npx electron-vite build && node scripts/ui-proof.cjs u3
```

Modes: `u3` keyboard only, `p1` camera requests before consent, `p3` video files after a run, `p4` files left after Delete everything, `b1` no camera left running after Esc during start-up, `sec` the window stays on the app page. On Linux without a screen, put `xvfb-run -a` in front.

`npx electron-vite dev -- --recorder` opens the bare G1 recorder used for the hold test. `scripts/video-session.mts` runs the same test from a phone video, for people without a webcam machine.

## Proofs that need you

Some rows can only be proven by you. The scripts read your files and never write them.

| Row | You make | Then run |
| --- | --- | --- |
| T1, T5 | A live session: `npx electron-vite dev -- --recorder`, then follow the voice | `node scripts/read-session.mjs evidence/sessions/<file>.json` and the same with `--delay` |
| U1 | `evidence/notes/U1.json`: three people, first initial, minutes taken, outcome | `node scripts/read-notes.mjs U1` |
| U2 | `evidence/notes/U2.json`: cover the camera, leave, turn off the light, cover your chest, talk | `node scripts/read-notes.mjs U2` |
| O2 | `evidence/notes/O2.json`: link, date, what the MyMRI listing says | `node scripts/read-notes.mjs O2` |
| R1 | `evidence/notes/R1.json`: section 2 of the spec as a tick list, with links | `node scripts/read-notes.mjs R1` |
| O1 | Nothing. Read the list it prints | `node scripts/check-tag.mjs <your DEV username>` |

The shape of each notes file is at the top of `scripts/read-notes.mjs`. Run each through `npm run evidence -- <ID> "<command>"` so it lands in the scorecard.
