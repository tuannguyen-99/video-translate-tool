import os from 'os'
import path from 'path'

export function getYtdlp() {
  if (os.platform() === 'win32') {
    return path.join(process.resourcesPath, 'bin', 'win', 'yt-dlp.exe') || ''
  }

  return path.join(process.resourcesPath, 'bin', 'yt-dlp') || ''
}
