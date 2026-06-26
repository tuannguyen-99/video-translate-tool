export function shouldSpeedUp(targetDuration: number, ttsDuration: number) {
  return ttsDuration > targetDuration * 1.8
}
