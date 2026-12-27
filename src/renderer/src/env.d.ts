export {};
declare global {
  interface Window {
    dryrun: {
      apiKey(): Promise<string>;
      saveSession(json: string, madeUp: boolean): Promise<string>;
      saveTry(json: string): Promise<string>;
      deleteAll(): Promise<number>;
    };
  }
}
