import { contextBridge, ipcRenderer } from "electron";
import "@smartspectra/node-sdk/preload";
contextBridge.exposeInMainWorld("dryrun", {
  apiKey: () => ipcRenderer.invoke("key:get") as Promise<string>,
  saveSession: (json: string, madeUp: boolean) =>
    ipcRenderer.invoke("session:save", json, madeUp) as Promise<string>,
  saveTry: (json: string) =>
    ipcRenderer.invoke("try:save", json) as Promise<string>,
  deleteAll: () => ipcRenderer.invoke("try:deleteAll") as Promise<number>,
});
