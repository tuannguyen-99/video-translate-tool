// services/backend/tts.ts

import { spawn } from 'child_process'
import path from 'path'
import { app } from 'electron'
import os from 'os'

const isWin = os.platform() === 'win32'

const ttsPath = isWin
  ? app.isPackaged
    ? path.join(process.resourcesPath, 'bin', 'win', 'tts.exe')
    : path.join(__dirname, '../../resources/bin/win/tts.exe')
  : app.isPackaged
    ? path.join(process.resourcesPath, 'bin', 'tts')
    : path.join(__dirname, '../../resources/bin/tts')

export function textToSpeech(text: string, outputPath: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(ttsPath, [text, outputPath], {
      env: {
        ...global.process.env,
        PYTHONIOENCODING: 'utf-8'
      }
    })

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')

    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    child.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    child.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(stderr))
      }
    })

    child.on('error', reject)
  })
}
