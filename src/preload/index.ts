import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  transcribe: (audioPath: string) => ipcRenderer.invoke('transcribe', audioPath),
  translateTexts: (texts: string[]) => ipcRenderer.invoke('translate-texts', texts),
  textToSpeech: (text: string, outputPath: string) => ipcRenderer.invoke('tts', text, outputPath),
  getDuration: (file: string) => ipcRenderer.invoke('getDuration', file),
  mergeTTS: (segments: any[], outputPath: string) =>
    ipcRenderer.invoke('mergeTTS', segments, outputPath),
  replaceAudio: (videoPath: string, voicePath: string, subtitlePath: string, outputPath: string) =>
    ipcRenderer.invoke('replace-audio', videoPath, voicePath, subtitlePath, outputPath),
  downloadVideo: (url: string, outputPath: string) =>
    ipcRenderer.invoke('downloadVideo', url, outputPath),
  speedUpAudio: (file: string, outputPath: string, speed: number) =>
    ipcRenderer.invoke('speedUpAudio', file, outputPath, speed),
  createSrt: (segments: any[], outputPath: string) =>
    ipcRenderer.invoke('createSrt', segments, outputPath)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
