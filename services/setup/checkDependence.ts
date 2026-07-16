import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import { app } from 'electron'
import { isPythonInstalled } from './pythonSetup'
import { isWhisperInstalled } from './dowloadWhisper'
import { getYtdlp } from '../../utils/getYtdlpPath'
import { getFFmpegPath } from '../../utils/getFfmpegPath'
import { getFFprobePath } from '../../utils/getFfprobePath'

const isWin = os.platform() === 'win32'

// Pattern giống transcribe.ts / translateService.ts / tts.ts
function getBinPath(name: string): string {
  if (isWin) {
    return app.isPackaged
      ? path.join(process.resourcesPath, 'bin', 'win', `${name}.exe`)
      : path.join(__dirname, '../../resources/bin/win', `${name}.exe`)
  }
  return app.isPackaged
    ? path.join(process.resourcesPath, 'bin', name)
    : path.join(__dirname, '../../resources/bin', name)
}

function checkBinExists(name: string): boolean {
  return fs.existsSync(getBinPath(name))
}

function checkExecutable(getPath: () => string): boolean {
  try {
    const p = getPath()
    console.log(`[checkDependencies] checkExecutable ${getPath.name}:`, p, fs.existsSync(p))
    return !!p && fs.existsSync(p)
  } catch (e) {
    console.error(`[checkDependencies] checkExecutable FAILED:`, e)
    return false
  }
}

export interface DependencyStatus {
  python: boolean
  ffmpeg: boolean
  ffprobe: boolean
  whisper: boolean
  transcribe: boolean
  translate: boolean
  tts: boolean
  ytdlp: boolean
}

function safeCheck(label: string, fn: () => boolean): boolean {
  try {
    const result = fn()
    console.log(`[checkDependencies] ${label}:`, result)
    return result
  } catch (err) {
    console.error(`[checkDependencies] ${label} FAILED:`, err)
    return false
  }
}

export function checkAllDependencies(): DependencyStatus {
  console.log('[checkDependencies] resourcesPath:', process.resourcesPath)
  console.log('[checkDependencies] isPackaged:', app.isPackaged)

  return {
    python: safeCheck('python', isPythonInstalled),
    ffmpeg: safeCheck('ffmpeg', () => checkExecutable(getFFmpegPath)),
    ffprobe: safeCheck('ffprobe', () => checkExecutable(getFFprobePath)),
    whisper: safeCheck('whisper', isWhisperInstalled),
    transcribe: safeCheck('transcribe', () => checkBinExists('transcribe')),
    translate: safeCheck('translate', () => checkBinExists('translate')),
    tts: safeCheck('tts', () => checkBinExists('tts')),
    ytdlp: safeCheck('ytdlp', () => checkExecutable(getYtdlp))
  }
}
