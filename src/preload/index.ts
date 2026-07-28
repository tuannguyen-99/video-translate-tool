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
  speedUpAudio: (file: string, outputPath: string, speed: number, targetDuration: number) =>
    ipcRenderer.invoke('speedUpAudio', file, outputPath, speed, targetDuration),
  createSrt: (segments: any[], outputPath: string) =>
    ipcRenderer.invoke('createSrt', segments, outputPath),
  checkPythonInstalled: () => ipcRenderer.invoke('check-python-installed'),
  installPython: () => ipcRenderer.invoke('install-python'),
  onPythonInstallDone: (callback) =>
    ipcRenderer.on('python-install-done', (_event, data) => callback(data)),
  onPythonInstallError: (callback) =>
    ipcRenderer.on('python-install-error', (_event, msg) => callback(msg)),
  checkWhisperInstalled: () => ipcRenderer.invoke('check-whisper-installed'),
  downloadWhisper: () => ipcRenderer.invoke('download-whisper'),
  onWhisperDownloadDone: (callback) =>
    ipcRenderer.on('whisper-download-done', (_event, data) => callback(data)),
  onWhisperDownloadError: (callback) =>
    ipcRenderer.on('whisper-download-error', (_event, msg) => callback(msg)),
  checkAllDependencies: () => ipcRenderer.invoke('check-all-dependencies'),
  mixBackgroundMusic: (voicePath: string, musicPath: string, outputPath: string, volume: number) =>
    ipcRenderer.invoke('mix-background-music', voicePath, musicPath, outputPath, volume),
  downloadVideoOther: (url: string, outputPath: string) =>
    ipcRenderer.invoke('downloadVideoOther', url, outputPath)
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
