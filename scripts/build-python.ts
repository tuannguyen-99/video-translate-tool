import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'

const OUTPUT_DIR = path.resolve('resources/bin/win')

const PYTHON_DIR = path.resolve('services/backend/win')

fs.mkdirSync(OUTPUT_DIR, {
  recursive: true
})

const jobs = [
  {
    name: 'Whisper',
    script: path.join(PYTHON_DIR, 'transcribe.py'),
    collect: 'faster_whisper'
  },
  {
    name: 'Translate',
    script: path.join(PYTHON_DIR, 'translate.py'),
    collect: 'deep_translator'
  },
  {
    name: 'TTS',
    script: path.join(PYTHON_DIR, 'tts.py'),
    collect: 'edge_tts'
  }
]

function run(job: (typeof jobs)[number]) {
  return new Promise<void>((resolve, reject) => {
    console.log(`\n===== Build ${job.name} =====`)

    const args = [
      '-m',
      'PyInstaller',
      '--onefile',
      '--distpath',
      OUTPUT_DIR,
      '--workpath',
      path.resolve('.pyinstaller/build'),
      '--specpath',
      path.resolve('.pyinstaller/spec'),
      '--collect-all',
      job.collect,
      job.script
    ]

    const child = spawn('python', args, {
      stdio: 'inherit',
      shell: true
    })

    child.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${job.name} build failed`))
    })
  })
}

;(async () => {
  for (const job of jobs) {
    await run(job)
  }

  console.log('\nDone!')
})()
