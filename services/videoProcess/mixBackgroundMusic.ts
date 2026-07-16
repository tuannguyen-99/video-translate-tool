import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'

/**
 * Trộn giọng đọc (voice) với nhạc nền (music) ở âm lượng nhỏ.
 * - Nhạc nền tự động loop nếu ngắn hơn giọng đọc
 * - Độ dài audio cuối cùng = độ dài giọng đọc (nhạc bị cắt vừa đủ)
 */
export function mixBackgroundMusic(
  voicePath: string,
  musicPath: string,
  outputPath: string,
  musicVolume: number = 0.15 // 0.1 - 0.2 là mức "nhỏ" hợp lý, nghe rõ giọng
) {
  return new Promise<string>((resolve, reject) => {
    const args = [
      '-y',
      '-i',
      voicePath,
      '-stream_loop',
      '-1',
      '-i',
      musicPath,
      '-filter_complex',
      `[1:a]volume=${musicVolume}[music];[0:a][music]amix=inputs=2:duration=first:dropout_transition=2`,
      '-c:a',
      'pcm_s16le',
      outputPath
    ]

    console.log(args.join(' '))

    const ffmpeg = spawn(getFFmpegPath(), args)

    let stderr = ''

    ffmpeg.stderr.on('data', (d) => {
      stderr += d.toString()
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath)
      } else {
        reject(new Error(`FFmpeg exited with code ${code}\n${stderr}`))
      }
    })

    ffmpeg.on('error', reject)
  })
}
