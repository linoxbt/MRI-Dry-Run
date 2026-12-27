import { createSignal } from './signal';
declare global {
  interface Window {
    dryrun: { apiKey(): Promise<string> };
  }
}
const log = (s: string) => {
  document.getElementById('log')!.textContent += s + '\n';
  console.log('[app]', s);
};
const key = await window.dryrun.apiKey();
log('key present: ' + !!key);
const sdk = createSignal(key, {
  chest: () => {},
  belly: () => {},
  rate: (r) => log('rate ' + JSON.stringify(r)),
  talking: () => {},
  view: (ok, c, hint) => log(`view ${ok} ${c} ${hint}`),
  status: (s) => log('status ' + s),
  stream: (s) => {
    (document.getElementById('cam') as HTMLVideoElement).srcObject = s;
    log('stream');
  },
  error: (c, m, r) => log(`error ${c} ${m} retry=${r}`),
});
try {
  await sdk.start();
  log('started');
} catch (e) {
  log('start failed: ' + (e as Error).message + ' code=' + (e as { code?: unknown }).code);
}
