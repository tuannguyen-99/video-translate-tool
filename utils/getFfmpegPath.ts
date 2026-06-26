import { app } from 'electron'
import os from 'os'
import path from 'path'
import ffmpegStatic from 'ffmpeg-static'

export function getFFmpegPath() {
  if (!app.isPackaged) {
    return ffmpegStatic || ''
  }

  if (os.platform() === 'win32') {
    return path.join(process.resourcesPath, 'bin', 'win', 'ffmpeg.exe') || ''
  }

  return path.join(process.resourcesPath, 'bin', 'ffmpeg') || ''
}
