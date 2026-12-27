import { contextBridge, ipcRenderer } from 'electron';
import '@smartspectra/node-sdk/preload';
contextBridge.exposeInMainWorld('dryrun', {
  apiKey: () => ipcRenderer.invoke('key:get') as Promise<string>,
});
