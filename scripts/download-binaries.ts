import fs from 'fs'
import path from 'path'
import https from 'https'
import binaries from './binaries'

const BIN_DIR = path.join(process.cwd(), 'resources', 'bin')

if (!fs.existsSync(BIN_DIR)) {
  fs.mkdirSync(BIN_DIR, { recursive: true })
}

const VERSION_FILE = path.join(BIN_DIR, 'versions.json')

let versions = {}

if (fs.existsSync(VERSION_FILE)) {
  versions = JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'))
}

function download(url, output) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(output)

    https
      .get(url, (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}`))
          return
        }

        const total = Number(response.headers['content-length']) || 0
        let downloaded = 0

        response.on('data', (chunk) => {
          downloaded += chunk.length

          if (total) {
            process.stdout.write(
              `\r${path.basename(output)} ${((downloaded / total) * 100).toFixed(1)}%`
            )
          }
        })

        response.pipe(file)

        file.on('finish', () => {
          file.close()

          console.log('')

          resolve('Done')
        })
      })
      .on('error', (err) => {
        fs.unlinkSync(output)

        reject(err)
      })
  })
}

;(async () => {
  for (const binary of binaries) {
    const output = path.join(BIN_DIR, binary.name)

    const needDownload = !fs.existsSync(output)

    if (!needDownload) {
      console.log(`✓ ${binary.name}`)

      continue
    }

    console.log(`Downloading ${binary.name}`)

    try {
      await download(binary.url, output)

      fs.writeFileSync(VERSION_FILE, JSON.stringify(versions, null, 4))

      console.log(`✔ ${binary.name}`)
    } catch (e) {
      console.error(`✗ ${binary.name}`)

      console.error(e)
    }
  }
})()
