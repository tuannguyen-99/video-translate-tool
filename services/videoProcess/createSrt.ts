import fs from 'fs'
import { formatSrtTime } from '../../utils/formatSrtTime'

export function createSrt(segments: any[], outputPath: string) {
  let content = ''

  segments.forEach((item, index) => {
    content += `${index + 1}\n`

    content += `${formatSrtTime(item.start)} --> ${formatSrtTime(item.end)}\n`

    content += `${item.translated}\n\n`
  })

  fs.writeFileSync(outputPath, content, 'utf8')

  return outputPath
}
