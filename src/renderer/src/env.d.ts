export {};
declare global {
  interface Window {
    // Only in the desktop app. The web page has no Electron bridge.
    dryrun?: {
      apiKey(): Promise<string>;
      saveSession(json: string, madeUp: boolean): Promise<string>;
      saveTry(json: string): Promise<string>;
      deleteAll(): Promise<number>;
    };
  }
}
