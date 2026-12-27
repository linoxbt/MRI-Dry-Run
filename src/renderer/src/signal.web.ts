// Stands in for signal.ts in the web build (vite.web.config.ts). The SmartSpectra SDK runs
// only in the desktop app, and the web page never holds an API key.
export function createSignal(): never {
  throw new Error("Live practice needs the desktop app.");
}
