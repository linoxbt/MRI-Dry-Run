// After the web build: the landing page becomes the site's front page and the recorded-session
// player moves to app.html. Both stay in dist-web, so their relative asset paths still work.
// Then the files the landing page links to are copied in, so a build from the repo is complete.
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync } from 'node:fs';
const d = 'dist-web';
if (!existsSync(`${d}/landing.html`)) throw new Error('landing.html missing from the web build');
renameSync(`${d}/index.html`, `${d}/app.html`);
renameSync(`${d}/landing.html`, `${d}/index.html`);
console.log('web pages: index.html (landing), app.html (recorded session)');

// The post's images: the cover is the page's share image, and the post loads the stills from here.
mkdirSync(`${d}/post`, { recursive: true });
for (const f of ['cover.png', 'still-hold.png', 'still-ruined.png']) {
  if (!existsSync(`post/${f}`)) throw new Error(`post/${f} missing`);
  copyFileSync(`post/${f}`, `${d}/post/${f}`);
}
// The demo's poster and captions are in the repo. The video is not: video files stay out of it.
mkdirSync(`${d}/demo`, { recursive: true });
for (const f of readdirSync('web/demo')) copyFileSync(`web/demo/${f}`, `${d}/demo/${f}`);
for (const f of ['poster.jpg', 'mri-dry-run-demo.vtt'])
  if (!existsSync(`${d}/demo/${f}`)) throw new Error(`web/demo/${f} missing`);
if (existsSync(`${d}/demo/mri-dry-run-demo.mp4`)) console.log('demo video: included');
else
  console.warn(
    'demo video: NOT included. Put mri-dry-run-demo.mp4 in web/demo/ to add it. ' +
      'Without it the landing page says the video plays on the live site.',
  );
