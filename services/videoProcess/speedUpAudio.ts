import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'

export function speedUpAudio(input: string, output: string, speed: number) {
  return new Promise<void>((resolve, reject) => {
    const filters: string[] = []

    while (speed > 2) {
      filters.push('atempo=2')
      speed /= 2
    }

    filters.push(`atempo=${speed.toFixed(3)}`)

    const ffmpeg = spawn(getFFmpegPath(), [
      '-y',
      '-i',
      input,
      '-filter:a',
      filters.join(','),
      output
    ])

    let stderr = ''

    ffmpeg.stderr.on('data', (d) => {
      stderr += d.toString()
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(stderr))
      }
    })

    ffmpeg.on('error', reject)
  })
}
