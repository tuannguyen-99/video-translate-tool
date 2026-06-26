export function groupSegments(segments, { maxChars = 120, maxGap = 0.8 } = {}) {
  if (!segments?.length) {
    return []
  }

  const groups: any[] = []

  let current: any[] = []
  let currentChars = 0

  const pushGroup = () => {
    if (!current.length) return

    groups.push({
      start: current[0].start,
      end: current[current.length - 1].end,
      text: current.map((s) => s.text).join(' '),
      translated: current.map((s) => s.translated).join(' '),
      segments: [...current]
    })

    current = []
    currentChars = 0
  }

  for (const seg of segments) {
    const prev = current[current.length - 1]

    const gap = prev ? seg.start - prev.end : 0

    const nextChars = currentChars + (seg.translated?.length || 0)

    const shouldSplit = current.length > 0 && (gap > maxGap || nextChars > maxChars)

    if (shouldSplit) {
      pushGroup()
    }

    current.push(seg)

    currentChars += seg.translated?.length || 0
  }

  pushGroup()

  return groups
}
