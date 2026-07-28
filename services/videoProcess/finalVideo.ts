import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'
import fs from 'fs'
import path from 'path'

export function replaceAudio(
  videoPath: string,
  voicePath: string,
  subtitlePath: string,
  outputPath: string
) {
  const subtitleFilter = subtitlePath.replace(/\\/g, '/')

  return new Promise((resolve, reject) => {
    // Đảm bảo thư mục chứa output tồn tại trước khi ffmpeg ghi file vào đó,
    // vì ffmpeg không tự tạo thư mục cha (khác lệnh mkdir -p)
    const outputDir = path.dirname(outputPath)
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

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
