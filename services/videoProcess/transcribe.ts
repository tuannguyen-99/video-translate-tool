import { spawn } from 'child_process'
import path from 'path'
import { app } from 'electron'

import os from 'os'
import { getModelPath } from '../setup/dowloadWhisper'

const isWin = os.platform() === 'win32'
const macos = app.isPackaged
  ? path.join(process.resourcesPath, 'bin', 'transcribe')
  : path.join(__dirname, '../../resources/bin/transcribe')
const win = app.isPackaged
  ? path.join(process.resourcesPath, 'bin', 'win', 'transcribe.exe')
  : path.join(__dirname, '../../resources/bin/win/transcribe.exe')
const whisperPath = isWin ? win : macos

export function transcribe(audioPath: string) {
  const modelPath = getModelPath()

  return new Promise((resolve, reject) => {
    const process = spawn(
      whisperPath, // macOS/Linux
      [audioPath, modelPath],
      {
        env: {
          ...global.process.env,
          PYTHONIOENCODING: 'utf-8'
        }
      }
    )

    process.stdout.setEncoding('utf8')
    process.stderr.setEncoding('utf8')

    let result = ''
    let stderr = ''

    process.stdout.on('data', (data) => {
      result += data.toString()
    })

    process.stderr.on('data', (data) => {
      console.error(data.toString())
      stderr += data.toString()
    })

    process.on('close', (code) => {
      console.log('EXIT CODE:', code)
      console.log('STDERR:', stderr)

      if (code === 0) {
        resolve(result)
      } else {
        reject(new Error(stderr))
      }
    })

    process.on('error', reject)
  })
}
