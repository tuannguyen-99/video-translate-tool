import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'

export function replaceAudio(
  videoPath: string,
  voicePath: string,
  subtitlePath: string,
  outputPath: string
) {
  const subtitleFilter = subtitlePath.replace(/\\/g, '/')

  return new Promise((resolve, reject) => {
    const ffmpeg = spawn(getFFmpegPath(), [
      '-y',

      '-i',
      videoPath,

      '-i',
      voicePath,

      '-vf',
      `subtitles=${subtitleFilter}`,

      // video gốc
      '-map',
      '0:v:0',

      // audio mới
      '-map',
      '1:a:0',

      '-c:v',
      'libx264',

      '-preset',
      'medium',

      '-crf',
      '23',

      '-c:a',
      'aac',

      outputPath
    ])

    let stderr = ''

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath)
      } else {
        reject(new Error(stderr))
      }
    })

    ffmpeg.on('error', reject)
  })
}
