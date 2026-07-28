import { app, dialog } from 'electron'
import path from 'path'
import fs from 'fs'

export async function uploadCookies() {
  const result = await dialog.showOpenDialog({
    title: 'Chọn file cookies.txt',
    filters: [{ name: 'Text Files', extensions: ['txt'] }],
    properties: ['openFile']
  })

  if (result.canceled || !result.filePaths.length) {
    return { success: false }
  }

  const sourcePath = result.filePaths[0]
  const destPath = path.join(app.getPath('userData'), 'cookies.txt')

  fs.copyFileSync(sourcePath, destPath)

  return { success: true, path: destPath }
}
