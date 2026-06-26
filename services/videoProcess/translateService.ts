import { spawn } from 'child_process'
import path from 'path'
import { app } from 'electron'

import os from 'os'

const isWin = os.platform() === 'win32'
const macos = app.isPackaged
  ? path.join(process.resourcesPath, 'bin', 'translate')
  : path.join(__dirname, '../../resources/bin/translate')
const win = app.isPackaged
  ? path.join(process.resourcesPath, 'bin', 'win', 'translate.exe')
  : path.join(__dirname, '../../resources/bin/win/translate.exe')

const translatePath = isWin ? win : macos

export function translateTexts(texts: string[]): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const py = spawn(translatePath, [JSON.stringify(texts)], {
      env: {
        ...global.process.env,
        PYTHONIOENCODING: 'utf-8'
      }
    })

    py.stdout.setEncoding('utf8')
    py.stderr.setEncoding('utf8')

    let stdout = ''
    let stderr = ''

    py.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    py.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    py.on('close', (code) => {
      if (code !== 0) {
        reject(stderr)
        return
      }

      resolve(JSON.parse(stdout))
    })
  })
}
