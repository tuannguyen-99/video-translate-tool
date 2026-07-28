import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      transcribe: (audioPath: string) => Promise<any>
      translateTexts: (texts: string) => Promise<any>
      textToSpeech: (text: string, outputPath: string) => Promise<any>
      getDuration: (file: string) => Promise<any>
      mergeTTS: (segments: any[], outputPath: string) => Promise<any>
      replaceAudio: (
        videoPath: string,
        voicePath: string,
        subtitlePath: string,
        outputPath: string
      ) => Promise<any>
      downloadVideo: (url: string, outputPath: string) => Promise<any>
      speedUpAudio: (
        file: string,
        outputPath: string,
        speed: number,
        targetDuration: number
      ) => Promise<any>
      createSrt: (segments: any[], outputPath: string) => Promise<any>
      checkPythonInstalled: () => Promise<any>
      installPython: () => Promise<any>
      onPythonInstallDone: (callback: (data: any) => void) => void
      onPythonInstallError: (callback: (msg: string) => void) => void
      checkWhisperInstalled: () => Promise<any>
      downloadWhisper: () => Promise<any>
      onWhisperDownloadDone: (callback: (data: any) => void) => void
      onWhisperDownloadError: (callback: (msg: string) => void) => void
      checkAllDependencies: () => Promise<DependencyStatus>
      mixBackgroundMusic: (
        voicePath: string,
        musicPath: string,
        outputPath: string,
        volume: number
      ) => Promise<any>
      downloadVideoOther: (url: string, outputPath: string) => Promise<any>
    }
  }
}
