import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
})

declare global {
  interface Window {
    electronAPI: {
      openFileDialog: () => Promise<any>
    }
  }
}
