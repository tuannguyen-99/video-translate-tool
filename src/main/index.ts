import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { extractAudio } from '../../services/videoProcess/extractAudio'
import { transcribe } from '../../services/videoProcess/transcribe'
import { translateTexts } from '../../services/videoProcess/translateService'
import { textToSpeech } from '../../services/videoProcess/tts'
import { getDuration } from '../../services/videoProcess/getDuration'
import { mergeTTS } from '../../services/videoProcess/mergeTTS'
import { replaceAudio } from '../../services/videoProcess/finalVideo'
import { downloadVideo } from '../../services/videoProcess/downloadVideo'
import { speedUpAudio } from '../../services/videoProcess/speedUpAudio'
import { createSrt } from '../../services/videoProcess/createSrt'
import { uploadCookies } from '../../services/common/upload-cookies'
import { installPython, isPythonInstalled } from '../../services/setup/pythonSetup'
import { downloadWhisper } from '../../services/setup/dowloadWhisper'
import { isWhisperInstalled } from '../../services/setup/dowloadWhisper'
import { checkAllDependencies } from '../../services/setup/checkDependence'
import { mixBackgroundMusic } from '../../services/videoProcess/mixBackgroundMusic'
import { downloadVideoOther } from '../../services/videoProcess/downloadVideoOther'
function createWindow(): void {
  // Create the browser window.
  // const mainWindow = new BrowserWindow({
  //   width: 900,
  //   height: 670,
  //   show: false,
  //   autoHideMenuBar: true,
  //   ...(process.platform === 'linux' ? { icon } : {}),
  //   webPreferences: {
  //     preload: join(__dirname, '../preload/index.js'),
  //     sandbox: false
  //   }
  // })

  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: join(__dirname, '../preload/index.js')
    }
  })

  mainWindow.maximize()

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  mainWindow.webContents.openDevTools()

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      {
        name: 'Media',
        extensions: ['mp4', 'mp3', 'wav', 'mov']
      }
    ]
  })

  return result.filePaths[0]
})

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  })

  return result.filePaths[0]
})

ipcMain.handle('open-folder', async (_, folder) => {
  shell.openPath(folder)
})

ipcMain.handle('extract-audio', async (_, input, outputDir) => {
  return await extractAudio(input, outputDir)
})

ipcMain.handle('transcribe', async (_, audioPath) => {
  const result = await transcribe(audioPath)

  return result
})

ipcMain.handle('translate-texts', async (_, texts: string[]) => {
  return await translateTexts(texts)
})

ipcMain.handle('tts', async (_, text: string, outputPath: string) => {
  await textToSpeech(text, outputPath)

  return outputPath
})
ipcMain.handle('getDuration', async (_, file: string) => {
  const duration = await getDuration(file)
  return duration
})
ipcMain.handle('mergeTTS', async (_, segments: any[], outputPath: string) => {
  const result = await mergeTTS(segments, outputPath)
  return result
})
ipcMain.handle(
  'replace-audio',
  async (_, videoPath: string, voicePath: string, subtitlePath: string, outputPath: string) => {
    const result = await replaceAudio(videoPath, voicePath, subtitlePath, outputPath)
    return result
  }
)
ipcMain.handle('downloadVideo', async (_, url: string, outputPath: string) => {
  const result = await downloadVideo(url, outputPath)
  return result
})

ipcMain.handle('speedUpAudio', async (_, file: string, outputPath: string, speed: number) => {
  const result = await speedUpAudio(file, outputPath, speed)
  return result
})
ipcMain.handle('createSrt', async (_, segments: any[], outputPath: string) => {
  const result = await createSrt(segments, outputPath)
  return result
})

ipcMain.handle('upload-cookies', async () => {
  const result = await uploadCookies()
  return result
})

ipcMain.handle('check-python-installed', () => {
  return isPythonInstalled()
})

ipcMain.handle('install-python', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) installPython(win)
  return { started: true }
})

ipcMain.handle('check-whisper-installed', () => {
  return isWhisperInstalled()
})

ipcMain.handle('download-whisper', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) downloadWhisper(win)
  return { started: true }
})

ipcMain.handle('check-all-dependencies', () => {
  return checkAllDependencies()
})

ipcMain.handle('mix-background-music', (_event, voicePath, musicPath, outputPath, volume) => {
  return mixBackgroundMusic(voicePath, musicPath, outputPath, volume)
})
ipcMain.handle('downloadVideoOther', (_event, url, outputPath) => {
  return downloadVideoOther(url, outputPath)
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
