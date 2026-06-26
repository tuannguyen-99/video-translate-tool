import { spawn } from 'child_process'
import { getYtdlp } from '../../utils/getYtdlpPath'

export function downloadVideo(url: string, output: string) {
  return new Promise((resolve, reject) => {
    const yt = spawn(getYtdlp(), [url, '-o', output])

    let stderr = ''

    yt.stdout.on('data', (data) => {
      console.log(data.toString())
    })

    yt.stderr.on('data', (data) => {
      const msg = data.toString()

      console.log('[yt-dlp error]', msg)

      stderr += msg
    })

    yt.on('error', (err) => {
      console.error('Spawn error:', err)
      reject(err)
    })

    yt.on('close', (code) => {
      console.log('yt-dlp exit code:', code)

      if (code === 0) {
        resolve(output)
      } else {
        reject(new Error(`yt-dlp exited with code ${code}\n${stderr}`))
      }
    })

    yt.on('error', (err) => {
      reject(err)
    })
  })
}
