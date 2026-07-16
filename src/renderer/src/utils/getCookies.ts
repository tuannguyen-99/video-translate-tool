import * as path from 'path'
import { app } from 'electron'

export function getCookiesPath() {
  return path.join(app.getPath('userData'), 'cookies.txt')
}
