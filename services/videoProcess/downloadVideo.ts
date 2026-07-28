import { spawn } from 'child_process'
import { app } from 'electron'
import * as path from 'path'
import * as fs from 'fs'
import { getYtdlp } from '../../utils/getYtdlpPath'

function getCookiesPath() {
  return path.join(app.getPath('userData'), 'cookies.txt')
}

export async function downloadVideo(url: string, output: string) {
  const cookiesPath = getCookiesPath()

  if (!fs.existsSync(cookiesPath)) {
    throw new Error('Chưa có cookies. Vui lòng upload cookies.txt trước khi tải video.')
  }

  return downloadWithCookiesFile(cookiesPath, url, output)
}

function downloadWithCookiesFile(cookiesPath: string, url: string, output: string) {
  return new Promise((resolve, reject) => {
    const args = ['--cookies', cookiesPath, url, '-o', output]

    const yt = spawn(getYtdlp(), args)

    let stderr = ''

    yt.stdout.on('data', (data) => {
      console.log(data.toString())
    })

    yt.stderr.on('data', (data) => {
      const msg = data.toString()
      console.log(msg)
      stderr += msg
    })

    yt.on('error', reject)

    yt.on('close', (code) => {
      if (code === 0) {
        resolve(output)
      } else {
        reject(new Error(stderr))
      }
    })
  })
}
