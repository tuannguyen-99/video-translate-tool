import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'
import path from 'path'

export function extractAudio(inputPath: string, outputDir: string) {
  return new Promise((resolve, reject) => {
    const outputPath = path.join(outputDir, 'audio.wav')

    const args = [
      '-y',
      '-i',
      inputPath,
      '-vn',
      '-acodec',
      'pcm_s16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      outputPath
    ]
    const ffmpeg = spawn(getFFmpegPath(), args)

    ffmpeg.stdout.on('data', (data) => {
      console.log(data.toString())
    })

    ffmpeg.stderr.on('data', (data) => {
      console.log(data.toString())
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath)
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`))
      }
    })

    ffmpeg.on('error', (err) => {
      reject(err)
    })
  })
}
