export function fixOverlap(segments) {
  const result = [...segments]

  for (let i = 1; i < result.length; i++) {
    const prev = result[i - 1]

    const prevEnd = prev.start + prev.ttsDuration

    if (result[i].start < prevEnd) {
      console.log('FIX OVERLAP', i)

      result[i].start = prevEnd + 0.1
    }
  }

  return result
}
