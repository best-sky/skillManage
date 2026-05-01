import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  versions: {
    node: process.versions.node,
    electron: process.versions.electron,
  },
  onServerReady: (callback: (url: string) => void) => {
    ipcRenderer.on('server-ready', (_event, url) => callback(url))
  },
})
