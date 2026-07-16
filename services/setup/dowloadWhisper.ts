import { spawn } from 'child_process'
import { app, BrowserWindow } from 'electron'
import * as path from 'path'
import * as fs from 'fs'
import * as os from 'os'

function getScriptPath() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'model', 'download-whisper.py')
    : path.join(__dirname, '..', '..', 'model', 'download-whisper.py')
}

export function getModelPath() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'models', 'large-v3-turbo')
    : path.join(__dirname, '..', '..', 'models', 'large-v3-turbo')
}

export function isWhisperInstalled(): boolean {
  const modelPath = getModelPath()
  return fs.existsSync(modelPath) && fs.readdirSync(modelPath).length > 0
}

export function downloadWhisper(mainWindow: BrowserWindow) {
  const scriptPath = getScriptPath()

  if (!fs.existsSync(scriptPath)) {
    mainWindow.webContents.send(
      'whisper-download-error',
      'Không tìm thấy script download-whisper.py'
    )
    return
  }

  // Ghi lệnh ra 1 file .bat tạm, tránh lỗi quoting của "start" khi truyền title qua spawn array
  const batPath = path.join(os.tmpdir(), 'download-whisper-run.bat')
  const batContent = [
    '@echo off',
    `python "${scriptPath}"`,
    'echo.',
    'echo Nhan phim bat ky de dong cua so nay...',
    'pause'
  ].join('\r\n')

  fs.writeFileSync(batPath, batContent)

  // Không dùng title -> không còn chuỗi có khoảng trắng cần quote -> tránh lỗi "Windows cannot find..."
  const child = spawn('cmd.exe', ['/c', 'start', '/wait', batPath], { windowsHide: false })

  child.on('error', (err) => {
    mainWindow.webContents.send('whisper-download-error', String(err))
  })

  child.on('close', () => {
    if (isWhisperInstalled()) {
      mainWindow.webContents.send('whisper-download-done', { success: true })
    } else {
      mainWindow.webContents.send('whisper-download-done', {
        success: false,
        error: 'Không tìm thấy model sau khi tải, vui lòng kiểm tra lại terminal'
      })
    }
  })
}
