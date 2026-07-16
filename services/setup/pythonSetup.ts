import { spawn, execSync } from 'child_process'
import { app, BrowserWindow } from 'electron'
import * as path from 'path'
import * as fs from 'fs'

function getScriptPath() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'model', 'install-python.bat')
    : path.join(__dirname, '..', '..', 'model', 'install-python.bat')
}

export function isPythonInstalled(): boolean {
  try {
    execSync('python --version', { stdio: 'ignore' })
    return true
  } catch {
    // fallback: kiểm tra path cài cho user (trường hợp vừa cài nhưng PATH session cũ chưa refresh)
    const userPy = path.join(
      process.env.LOCALAPPDATA || '',
      'Programs',
      'Python',
      'Python311',
      'python.exe'
    )
    return fs.existsSync(userPy)
  }
}

export function installPython(mainWindow: BrowserWindow) {
  const scriptPath = getScriptPath()

  if (!fs.existsSync(scriptPath)) {
    mainWindow.webContents.send('python-install-error', 'Không tìm thấy script install-python.bat')
    return
  }

  // Không dùng title -> tránh lỗi "Windows cannot find..." do quoting khi spawn với mảng argument
  const child = spawn('cmd.exe', ['/c', 'start', '/wait', scriptPath], { windowsHide: false })

  child.on('error', (err) => {
    mainWindow.webContents.send('python-install-error', String(err))
  })

  child.on('close', () => {
    if (isPythonInstalled()) {
      mainWindow.webContents.send('python-install-done', { success: true })
    } else {
      mainWindow.webContents.send('python-install-done', {
        success: false,
        error: 'Không xác nhận được Python sau khi cài, vui lòng kiểm tra lại terminal'
      })
    }
  })
}
