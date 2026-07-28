import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'

// Giới hạn tốc độ đọc tối đa để giọng không bị méo/khó nghe
const MAX_SPEED = 1.8

export function speedUpAudio(
  input: string,
  output: string,
  speed: number,
  targetDuration?: number
) {
  return new Promise<void>((resolve, reject) => {
    // Giới hạn tốc độ, tránh giọng bị tăng tốc quá mức nghe không tự nhiên
    const cappedSpeed = Math.min(speed, MAX_SPEED)

    const filters: string[] = []
    let remaining = cappedSpeed

    while (remaining > 2) {
      filters.push('atempo=2')
      remaining /= 2
    }

    filters.push(`atempo=${remaining.toFixed(3)}`)

    const args = ['-y', '-i', input, '-filter:a', filters.join(',')]

    // QUAN TRỌNG: cắt cứng theo targetDuration nếu có
    // Đảm bảo audio KHÔNG BAO GIỜ vượt quá khung thời gian gốc,
    // tránh dồn lệch (drift) cộng dồn qua các đoạn phía sau.
    // Đánh đổi: nếu vẫn còn dư sau khi tăng tốc tối đa, phần cuối câu sẽ bị cắt bớt
    // -> tốt hơn nhiều so với để cả video lệch tiếng dần về sau.
    if (targetDuration) {
      args.push('-t', targetDuration.toFixed(3))
    }

    args.push(output)

    const ffmpeg = spawn(getFFmpegPath(), args)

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
