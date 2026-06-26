import { spawn } from 'child_process'
import { getFFprobePath } from '../../utils/getFfprobePath'

export function getDuration(file: string) {
  return new Promise<number>((resolve, reject) => {
    const probe = spawn(getFFprobePath(), [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      file
    ])

    let output = ''
    let stderr = ''

    probe.stdout.on('data', (data) => {
      stderr += data.toString()
    })

    probe.stdout.on('data', (d) => {
      output += d.toString()
    })

    probe.on('close', (code) => {
      console.log('EXIT CODE:', code)
      console.log('STDERR:', stderr)
      resolve(Number(output))
    })

    probe.on('error', reject)
  })
}
