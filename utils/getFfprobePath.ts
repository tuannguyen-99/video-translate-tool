import { app } from 'electron'
import os from 'os'
import path from 'path'
import ffprobeStatic from 'ffprobe-static'

export function getFFprobePath() {
  if (!app.isPackaged) {
    return ffprobeStatic || ''
  }

  if (os.platform() === 'win32') {
    return path.join(process.resourcesPath, 'bin', 'win', 'ffprobe.exe') || ''
  }

  return path.join(process.resourcesPath, 'bin', 'ffprobe') || ''
}
