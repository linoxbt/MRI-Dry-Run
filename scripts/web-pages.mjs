// After the web build: the landing page becomes the site's front page and the recorded-session
// player moves to app.html. Both stay in dist-web, so their relative asset paths still work.
import { renameSync, existsSync } from 'node:fs';
const d = 'dist-web';
if (!existsSync(`${d}/landing.html`)) throw new Error('landing.html missing from the web build');
renameSync(`${d}/index.html`, `${d}/app.html`);
renameSync(`${d}/landing.html`, `${d}/index.html`);
console.log('web pages: index.html (landing), app.html (recorded session)');
