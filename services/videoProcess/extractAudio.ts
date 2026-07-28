import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'
import path from 'path'
import fs from 'fs'

export function extractAudio(inputPath: string, outputDir: string) {
  return new Promise((resolve, reject) => {
    // Kiểm tra input file có thực sự tồn tại trước khi spawn,
    // tránh trường hợp ffmpeg fail vì không tìm thấy file (path sai/UNC path lỗi)
    if (!fs.existsSync(inputPath)) {
      reject(new Error(`Input file không tồn tại: ${inputPath}`))
      return
    }

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

    const outputPath = path.join(outputDir, 'audio.wav')
    const ffmpegPath = getFFmpegPath()

    if (!fs.existsSync(ffmpegPath)) {
      reject(new Error(`Không tìm thấy ffmpeg.exe tại: ${ffmpegPath}`))
      return
    }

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

    console.log('[extractAudio] ffmpegPath:', ffmpegPath)
    console.log('[extractAudio] args:', args)

    const ffmpeg = spawn(ffmpegPath, args)

    let stderrLog = ''

    ffmpeg.stdout.on('data', (data) => {
      console.log(data.toString())
    })

    ffmpeg.stderr.on('data', (data) => {
      const text = data.toString()
      stderrLog += text
      console.log(text)
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath)
      } else {
        // Kèm theo toàn bộ log stderr của ffmpeg vào error message
        // để biết chính xác lý do fail thay vì chỉ có exit code
        reject(new Error(`FFmpeg exited with code ${code}\n${stderrLog}`))
      }
    })

    ffmpeg.on('error', (err) => {
      reject(new Error(`Không thể chạy ffmpeg: ${err.message}`))
    })
  })
}
