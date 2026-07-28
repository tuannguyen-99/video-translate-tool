import { app } from 'electron'
import { spawn } from 'child_process'
import * as path from 'path'
import * as fs from 'fs'

function getCookiesPath() {
  return path.join(app.getPath('userData'), 'cookies.txt')
}

function getDownloadDouyinPath(): string {
  const isDev = !app.isPackaged
  return isDev
    ? path.join(__dirname, '../../resources/bin/win/download_douyin.exe')
    : path.join(process.resourcesPath, 'bin/win/download_douyin.exe')
}

interface DownloadResult {
  status: 'success' | 'error'
  aweme_id?: string
  desc?: string
  nickname?: string
  output_dir?: string
  message?: string
}

export async function downloadVideoOther(url: string, output: string) {
  const cookiesPath = getCookiesPath()

  if (!fs.existsSync(cookiesPath)) {
    throw new Error('Chưa có cookies. Vui lòng upload cookies.txt trước khi tải video.')
  }

  return await downloadWithCookiesFile(cookiesPath, url, output)
}

function extractJsonResult(raw: string): DownloadResult {
  const startMarker = '###JSON_RESULT_START###'
  const endMarker = '###JSON_RESULT_END###'
  const startIdx = raw.indexOf(startMarker)
  const endIdx = raw.indexOf(endMarker)

  if (startIdx === -1 || endIdx === -1) {
    throw new Error(`Không tìm thấy marker JSON trong output: ${raw}`)
  }

  const jsonStr = raw.slice(startIdx + startMarker.length, endIdx)
  return JSON.parse(jsonStr)
}

function downloadWithCookiesFile(
  cookiesPath: string,
  url: string,
  output: string
): Promise<DownloadResult> {
  return new Promise((resolve, reject) => {
    const binPath = getDownloadDouyinPath()
    const outputDir = path.join(output, 'downloads')

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
    }

    const proc = spawn(binPath, [url, cookiesPath, outputDir])

    let stdoutData = ''
    let stderrData = ''

    proc.stdout.on('data', (data) => {
      stdoutData += data.toString('utf-8')
    })

    proc.stderr.on('data', (data) => {
      stderrData += data.toString('utf-8')
      console.error(`[download_douyin] ${data}`)
    })

    proc.on('error', (err) => {
      reject(new Error(`Không thể chạy download_douyin.exe: ${err.message}`))
    })

    proc.on('close', (code) => {
      if (code === 0) {
        try {
          const result = extractJsonResult(stdoutData)
          resolve(result)
        } catch (e) {
          reject(new Error(`Không parse được kết quả trả về: ${stdoutData}`))
        }
      } else {
        // Thử parse lỗi JSON từ stderr (script ghi lỗi dạng JSON kèm marker ra stderr)
        try {
          const errorResult = extractJsonResult(stderrData)
          reject(new Error(errorResult.message || 'Tải video thất bại'))
        } catch (e) {
          reject(new Error(`download_douyin.exe thoát với mã lỗi ${code}: ${stderrData}`))
        }
      }
    })
  })
}
