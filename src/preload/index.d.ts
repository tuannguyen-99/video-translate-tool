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
      speedUpAudio: (file: string, outputPath: string, speed: number) => Promise<any>
      createSrt: (segments: any[], outputPath: string) => Promise<any>
    }
  }
}
