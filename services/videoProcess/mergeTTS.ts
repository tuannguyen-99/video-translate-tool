import { spawn } from 'child_process'
import { getFFmpegPath } from '../../utils/getFfmpegPath'

export function mergeTTS(segments: any[], outputPath: string) {
  return new Promise<string>((resolve, reject) => {
    const args: string[] = ['-y']

    // input files
    segments.forEach((item) => {
      args.push('-i')
      args.push(item.audioPath)
    })

    // build filter_complex
    let filter = ''

    segments.forEach((item, index) => {
      const delay = Math.round(item.start * 1000)

      filter += `[${index}:a]adelay=${delay}:all=1[a${index}];`
    })

    const mixInputs = segments.map((_, index) => `[a${index}]`).join('')

    filter += `${mixInputs}amix=inputs=${segments.length}:duration=longest,volume=${segments.length}`

    args.push('-filter_complex', filter, '-c:a', 'pcm_s16le', outputPath)

    console.log(args.join(' '))

    const ffmpeg = spawn(getFFmpegPath(), args)

    let stderr = ''

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString()
      console.log(data.toString())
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
