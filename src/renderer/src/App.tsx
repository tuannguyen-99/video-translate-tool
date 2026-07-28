import { useEffect, useState } from 'react'
import { FolderOpen, Volume2, Folder, CheckCircle2 } from 'lucide-react'
import { motion } from 'framer-motion'
const { ipcRenderer } = window.require('electron')
import { fixOverlap } from './utils/fixOverLap'
import { groupSegments } from './utils/groupSegments'
import { DouyinHandler, DouyinDownloader } from 'polydl'
import { getCookiesPath } from './utils/getCookies'

const DEPENDENCY_LABELS: Record<string, string> = {
  python: 'Python',
  ffmpeg: 'FFmpeg',
  ffprobe: 'FFprobe',
  whisper: 'Whisper Model',
  transcribe: 'Transcribe',
  translate: 'Translate',
  tts: 'TTS',
  ytdlp: 'yt-dlp'
}

const App = () => {
  const [file, setFile] = useState('')
  const [output, setOutput] = useState('')
  const [segment, setSegment] = useState<any[]>([])
  const [outputAudio, setOutputAudio] = useState('')
  const [mergeAudio, setMergeAudio] = useState('')
  const [srt, setSrt] = useState('')

  const [dependencies, setDependencies] = useState<
    { id: string; name: string; installed: boolean; downloading?: boolean }[]
  >(
    Object.keys(DEPENDENCY_LABELS).map((id) => ({
      id,
      name: DEPENDENCY_LABELS[id],
      installed: false
    }))
  )

  const [checkingDeps, setCheckingDeps] = useState(true)

  const [jobs, setJobs] = useState<
    {
      id: string
      url: string
      status: 'waiting' | 'running' | 'success' | 'failed'
      step:
        | 'waiting'
        | 'download'
        | 'extract'
        | 'transcribe'
        | 'translate'
        | 'tts'
        | 'merge'
        | 'done'
      error?: string
    }[]
  >([])

  // const [resultVideo, setResultVideo] = useState([])
  // const [removeAudio, setRemoveAudio] = useState(false)

  const [status, setStatus] = useState('Chưa xử lý')

  const [text, setText] = useState('')
  const [url, setUrl] = useState('')

  const [cookiesStatus, setCookiesStatus] = useState<string>('')

  const [musicPath, setMusicPath] = useState('')

  const handleSelectMusic = async () => {
    const path = await window.api.selectFile({
      filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'm4a'] }]
    })
    if (path) setMusicPath(path)
  }

  const refreshDependencies = async () => {
    setCheckingDeps(true)
    const status = await window.api.checkAllDependencies()

    setDependencies((prev) =>
      prev.map((d) => ({ ...d, installed: status[d.id as keyof typeof status] ?? false }))
    )
    setCheckingDeps(false)
  }

  useEffect(() => {
    refreshDependencies()
  }, [])

  useEffect(() => {
    window.api.checkPythonInstalled().then((installed: boolean) => {
      setDependencies((prev) => prev.map((d) => (d.id === 'python' ? { ...d, installed } : d)))
    })

    window.api.checkWhisperInstalled().then((installed: boolean) => {
      setDependencies((prev) => prev.map((d) => (d.id === 'whisper' ? { ...d, installed } : d)))
    })

    window.api.onPythonInstallDone((data: { success: boolean; error?: string }) => {
      setDependencies((prev) =>
        prev.map((d) =>
          d.id === 'python' ? { ...d, installed: data.success, downloading: false } : d
        )
      )
      refreshDependencies()

      if (!data.success) alert(data.error || 'Cài Python thất bại')
    })

    window.api.onPythonInstallError((msg: string) => {
      setDependencies((prev) =>
        prev.map((d) => (d.id === 'python' ? { ...d, downloading: false } : d))
      )
      alert(msg)
    })

    window.api.onWhisperDownloadDone((data: { success: boolean; error?: string }) => {
      setDependencies((prev) =>
        prev.map((d) =>
          d.id === 'whisper' ? { ...d, installed: data.success, downloading: false } : d
        )
      )
      refreshDependencies()

      if (!data.success) alert(data.error || 'Tải model thất bại')
    })

    window.api.onWhisperDownloadError((msg: string) => {
      setDependencies((prev) =>
        prev.map((d) => (d.id === 'whisper' ? { ...d, downloading: false } : d))
      )
      alert(msg)
    })
  }, [])

  const handleDownloadDependency = async (id: string) => {
    if (id === 'python') {
      setDependencies((prev) =>
        prev.map((d) => (d.id === 'python' ? { ...d, downloading: true } : d))
      )
      await window.api.installPython()
      return
    }

    if (id === 'whisper') {
      const pythonReady = dependencies.find((d) => d.id === 'python')?.installed
      if (!pythonReady) {
        alert('Vui lòng cài Python trước khi tải Whisper Model')
        return
      }
      setDependencies((prev) =>
        prev.map((d) => (d.id === 'whisper' ? { ...d, downloading: true } : d))
      )
      await window.api.downloadWhisper()
    }
  }

  const uploadCookies = async () => {
    const result = await ipcRenderer.invoke('upload-cookies')
    if (result?.success) {
      setCookiesStatus(`Đã cập nhật cookies lúc ${new Date().toLocaleTimeString()}`)
    } else {
      setCookiesStatus('Upload cookies thất bại')
    }
  }

  const selectFile = async () => {
    const path = await ipcRenderer.invoke('select-file')

    if (path) {
      setFile(path)
      setOutputAudio('')
    }
  }

  const selectFolder = async () => {
    const path = await ipcRenderer.invoke('select-folder')

    if (path) {
      setOutput(path)
    }
  }

  const openFolder = async () => {
    if (!output) return

    ipcRenderer.invoke('open-folder', output)
  }

  async function handleExtractAudio() {
    try {
      setStatus('Đang tách audio...')
      setOutputAudio('')
      const audioPath = await await ipcRenderer.invoke('extract-audio', file, output)
      console.log(audioPath)
      setOutputAudio(audioPath)
      setStatus('Tách audio thành công')
    } catch (err) {
      console.error(err)
      setOutputAudio('')

      setStatus('Tách audio thất bại')
    }
  }

  const handleSpeechToText = async () => {
    try {
      setStatus('Đang dịch âm thanh...')

      const result = await window.api.transcribe(outputAudio)

      console.log(result, '??result')

      const segments = JSON.parse(result)

      const texts = segments.map((item) => item.text)

      const translated = await window.api.translateTexts(texts)
      console.log(translated, '??translated')

      const resultTranslate = segments.map((segment, index) => ({
        ...segment,
        translated: translated[index]
      }))

      console.log(resultTranslate, '??resultTranslate')

      const srtPath = `${output}\\subtitles.srt`

      const srtResult = await window.api.createSrt(resultTranslate, srtPath)

      setSrt(srtResult)

      const chunks = groupSegments(resultTranslate, {
        maxChars: 120,
        maxGap: 0.8
      })

      console.log(`${resultTranslate.length} segments -> ${chunks.length} chunks`)
      console.log(chunks)
      setSegment(chunks)

      const fullText = resultTranslate.map((item) => item.translated?.trim()).join('. ')

      setText(fullText)

      setStatus('Dịch thành công')
    } catch (err) {
      console.error(err)
      setStatus('Dịch thất bại')
    }
  }

  async function handleTTS() {
    try {
      if (!segment.length) {
        alert('Chưa có dữ liệu dịch')
        return
      }

      setStatus('Đang tạo giọng nói...')

      const updated: any = [...segment]

      for (let i = 0; i < updated.length; i++) {
        const outputPath = `${output}\\tts_${i}.wav`
        console.log(i, '??', updated[i].translated)

        await window.api.textToSpeech(updated[i].translated, outputPath)

        updated[i].audioPath = outputPath
      }

      console.log(updated, '??textToSpeech')

      for (let i = 0; i < updated.length; i++) {
        const duration = await window.api.getDuration(updated[i].audioPath)

        const target = updated[i].end - updated[i].start

        console.log('target:', target, 'tts:', duration)

        if (duration > target) {
          const speed = duration / target

          const fixedPath = `${output}\\tts_fixed_${i}.wav`

          // Luôn truyền target làm giới hạn cứng -> đảm bảo audio không bao giờ
          // vượt quá khung thời gian gốc, tránh dồn lệch cộng dồn về sau
          await window.api.speedUpAudio(updated[i].audioPath, fixedPath, speed, target)

          updated[i].audioPath = fixedPath

          updated[i].ttsDuration = await window.api.getDuration(fixedPath)

          console.log('SPEED UP', i, speed)
        } else {
          updated[i].audioPath = `${output}\\tts_${i}.wav`
          updated[i].ttsDuration = duration
        }
      }

      updated.forEach((item, index) => {
        const target = item.end - item.start

        console.log({
          index,
          target,
          tts: item.ttsDuration,
          ratio: item.ttsDuration / target
        })
      })

      const fixedSegments = fixOverlap(updated)

      for (let i = 1; i < fixedSegments.length; i++) {
        const prev = fixedSegments[i - 1]

        const overlap = prev.start + prev.ttsDuration - fixedSegments[i].start

        console.log(i, overlap, '???fixedSegments')
      }

      const mergedTTS = await window.api.mergeTTS(fixedSegments, `${output}\\merged_tts.wav`)
      // const outputPath = `${output}\\tts_text.wav`

      // await window.api.textToSpeech(text, outputPath)
      // setTTS(outputPath)
      console.log('mergedTTS', mergedTTS)
      setMergeAudio(mergedTTS)
      setSegment(updated)

      setStatus('Tạo giọng nói thành công')
    } catch (err) {
      console.error(err)
      setStatus('Tạo giọng nói thất bại')
    }
  }

  async function handleProcessVideo() {
    try {
      setStatus('Đang xử lý video...')

      let audioForVideo = mergeAudio

      if (musicPath) {
        setStatus('Đang trộn nhạc nền...')
        const mixedPath = `${output}\\merged_with_music.wav`
        audioForVideo = await window.api.mixBackgroundMusic(mergeAudio, musicPath, mixedPath, 0.15)
      }

      setStatus('Đang xử lý video...')
      const finalOutput = `${output}\\finalVideo.mp4`
      const finalVideo = await window.api.replaceAudio(file, audioForVideo, srt, finalOutput)
      console.log('finalVideo', finalVideo)
      setTimeout(() => {
        setStatus('Xử lý video thành công')
      }, 2000)
    } catch (err) {
      console.error(err)
      setStatus('Xử lý video thất bại')
    }
  }

  async function exportFile() {
    setStatus('Đang xuất file...')

    setTimeout(() => {
      setStatus('Xuất file thành công')
    }, 2000)
  }

  async function onPressDownload() {
    try {
      setStatus('Đang Download Video...')

      const urls = url
        .split(',')
        .map((link) => link.trim())
        .filter((link) => link.length > 0)

      console.log('???url', urls)

      const queue = urls.map((item) => ({
        id: crypto.randomUUID(),
        url: item,
        status: 'waiting',
        step: 'waiting'
      }))

      console.log(queue, '???queue')

      processQueue(queue)

      // console.log('urls', urls)

      // const results: any[] = []

      // for (const url of urls) {
      //   const file = await window.api.downloadVideo(url, `${output}\\${Date.now()}.mp4`)
      //   console.log('Downloaded file:', file)
      //   if (file) {
      //     results.push({
      //       url,
      //       success: true,
      //       file
      //     })
      //   } else {
      //     results.push({
      //       url,
      //       success: false,
      //       error: 'error'
      //     })
      //   }
      // }
      // console.log('Download results:', results)

      setTimeout(() => {
        setStatus('Download Video thành công')
      }, 2000)
    } catch (err) {
      setStatus('Download Video Thất bại')
      console.log('Downloaded error:', err)
    }
  }

  async function processQueue(queue) {
    for (const job of queue) {
      try {
        setJobs((prev) => [...prev, job])

        await processJob(job)
      } catch (e) {
        console.error(e)
      }
    }
  }

  function updateJob(id, data) {
    setJobs((prev) =>
      prev.map((job) =>
        job.id === id
          ? {
              ...job,
              ...data
            }
          : job
      )
    )
  }

  const outputDir = ({
    name,
    folder,
    isName = true,
    outputPathDir
  }: {
    name?: string
    folder?: string
    isName?: boolean
    outputPathDir: string
  }): string => {
    if (!isName) {
      return outputPathDir
    }
    if (folder) {
      return `${outputPathDir}\\${folder}\\${name}`
    } else {
      return `${outputPathDir}\\${name}`
    }
  }

  async function processJob(job) {
    //download video
    updateJob(job.id, {
      status: 'running',
      step: 'download'
    })

    const outputPathDir = `${output}\\${Date.now()}`

    const video = await window.api.downloadVideoOther(
      job.url,
      outputDir({ isName: false, outputPathDir })
    )

    console.log('???????video', video)
    // tách audios
    updateJob(job.id, {
      step: 'extract'
    })

    const inputVideo = `${video?.output_dir}\\${video?.aweme_id}_video.mp4`

    const audio = await await ipcRenderer.invoke(
      'extract-audio',
      inputVideo,
      outputDir({ isName: false, outputPathDir })
    )

    //speech to text
    updateJob(job.id, {
      step: 'transcribe'
    })

    const segmentsAudio = await window.api.transcribe(audio)

    // translate CN to VI
    updateJob(job.id, {
      step: 'translate'
    })

    const segments = JSON.parse(segmentsAudio)

    const texts = segments.map((item) => item.text)

    const translated = await window.api.translateTexts(texts)

    const resultTranslate = segments.map((segment, index) => ({
      ...segment,
      translated: translated[index]
    }))

    const srtPath = outputDir({ name: 'subtitles.srt', outputPathDir })

    const srtResult = await window.api.createSrt(resultTranslate, srtPath)

    const chunks = groupSegments(resultTranslate, {
      maxChars: 120,
      maxGap: 0.8
    })

    // text to speech
    updateJob(job.id, {
      step: 'tts'
    })

    const updated: any = [...chunks]

    for (let i = 0; i < updated.length; i++) {
      const outputTTSPath = outputDir({ name: `tts-${i}.wav`, outputPathDir })

      await window.api.textToSpeech(updated[i].translated, outputTTSPath)

      updated[i].audioPath = outputTTSPath
    }

    for (let i = 0; i < updated.length; i++) {
      const duration = await window.api.getDuration(updated[i].audioPath)

      const target = updated[i].end - updated[i].start

      if (duration > target) {
        const speed = duration / target

        const fixedPath = outputDir({ name: `tts_fixed-${i}.wav`, outputPathDir })

        // Luôn truyền target làm giới hạn cứng -> tránh dồn lệch cộng dồn về sau
        await window.api.speedUpAudio(updated[i].audioPath, fixedPath, speed, target)

        updated[i].audioPath = fixedPath

        updated[i].ttsDuration = await window.api.getDuration(fixedPath)
      } else {
        updated[i].audioPath = outputDir({ name: `tts-${i}.wav`, outputPathDir })
        updated[i].ttsDuration = duration
      }
    }

    updated.forEach((item, index) => {
      const target = item.end - item.start

      console.log({
        index,
        target,
        tts: item.ttsDuration,
        ratio: item.ttsDuration / target
      })
    })

    const fixedSegments = fixOverlap(updated)

    for (let i = 1; i < fixedSegments.length; i++) {
      const prev = fixedSegments[i - 1]

      const overlap = prev.start + prev.ttsDuration - fixedSegments[i].start

      console.log(i, overlap, '???fixedSegments')
    }

    // merge audio
    updateJob(job.id, {
      step: 'merge'
    })

    const mergedTTS = await window.api.mergeTTS(
      fixedSegments,
      outputDir({ name: 'merged_tts.wav', outputPathDir })
    )

    const finalOutput = outputDir({
      name: `finalVideo-${video?.aweme_id}.mp4`,
      folder: 'result',
      outputPathDir
    })
    await window.api.replaceAudio(inputVideo, mergedTTS, srtResult, finalOutput)

    updateJob(job.id, {
      status: 'success',
      step: 'done'
    })
  }

  async function retryJob(job) {
    return job
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-8">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto gap-4"
      >
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-500 flex items-center justify-center">
            <Volume2 size={28} />
          </div>
          <div>
            <h1 className="text-4xl font-bold">MMO Video Translator</h1>
            <p className="text-slate-400 mt-1">Translate • TTS • Export</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-6 h-[calc(100vh-140px)]">
          <div className="bg-slate-900/80 backdrop-blur rounded-3xl border border-slate-800 p-6 overflow-auto gap-4">
            <h2 className="text-xl font-semibold mb-6">Input</h2>

            <button
              onClick={selectFolder}
              className="w-full bg-slate-800 hover:bg-slate-700 transition rounded-2xl py-4 flex items-center justify-center gap-3 mb-6"
            >
              <Folder />
              Chọn thư mục lưu
            </button>

            <div className="bg-slate-800 rounded-2xl p-4 break-all text-sm mb-6">
              {output || 'Chưa chọn thư mục'}
            </div>

            <button
              onClick={uploadCookies}
              className="w-full bg-amber-600 hover:bg-amber-500 transition rounded-2xl py-4 flex items-center justify-center gap-3 mb-6"
            >
              <FolderOpen />
              Upload Cookies Douyin (.txt)
            </button>

            {cookiesStatus && (
              <div className="bg-slate-800 rounded-2xl p-4 break-all text-sm text-emerald-400 mb-6">
                {cookiesStatus}
              </div>
            )}

            <div className="space-y-5">
              <textarea
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Nhập url video Douyin/TikTok (có thể nhập nhiều url, cách nhau bằng dấu ,)"
                className="w-full h-72 bg-slate-800 rounded-2xl p-4 outline-none resize-none"
              />

              <button
                onClick={onPressDownload}
                className="w-full bg-purple-600 hover:bg-purple-500 transition rounded-2xl py-4 font-medium"
              >
                Start
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSelectMusic}
                  className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm"
                >
                  Chọn nhạc nền
                </button>
                {musicPath && <span className="text-sm text-slate-400 truncate">{musicPath}</span>}
              </div>

              {/* <button
                onClick={selectFile}
                className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 transition rounded-2xl py-4 "
              >
                <FolderOpen />
                Chọn File
              </button>

              <div className="bg-slate-800 rounded-2xl p-4 text-sm break-all">
                {file || 'Chưa chọn file'}
              </div>

              <button onClick={handleExtractAudio} className="bg-blue-600 px-4 py-3 rounded-xl">
                Tách Audio
              </button>

              <button
                onClick={handleSpeechToText}
                className="w-full bg-purple-600 hover:bg-purple-500 transition rounded-2xl py-4 font-medium"
              >
                Dịch âm thanh ra text
              </button>

              <button
                onClick={handleTTS}
                className="w-full bg-emerald-600 hover:bg-emerald-500 transition rounded-2xl py-4 font-medium"
              >
                Text To Speech
              </button>

              <button
                onClick={handleProcessVideo}
                className="w-full bg-emerald-600 hover:bg-emerald-500 transition rounded-2xl py-4 font-medium"
              >
                Ghép Audio vào Video
              </button> */}
            </div>

            <hr className="my-8 border-slate-700" />

            <h2 className="text-xl font-semibold mb-6">Output</h2>

            <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2">
              {jobs.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
                  Chưa có tác vụ nào
                </div>
              )}

              {jobs.map((job) => (
                <div key={job.id} className="rounded-2xl bg-slate-800 border border-slate-700 p-4">
                  {/* URL */}
                  <div className="text-sm font-medium break-all">{job.url}</div>

                  {/* Status */}
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2">
                      {job.status === 'waiting' && (
                        <>
                          <div className="w-2 h-2 rounded-full bg-gray-400" />
                          <span className="text-gray-400 text-sm">Đang chờ</span>
                        </>
                      )}

                      {job.status === 'running' && (
                        <>
                          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                          <span className="text-blue-400 text-sm">Đang xử lý</span>
                        </>
                      )}

                      {job.status === 'success' && (
                        <>
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          <span className="text-green-400 text-sm">Thành công</span>
                        </>
                      )}

                      {job.status === 'failed' && (
                        <>
                          <div className="w-2 h-2 rounded-full bg-red-500" />
                          <span className="text-red-400 text-sm">Thất bại</span>
                        </>
                      )}
                    </div>

                    {job.status === 'failed' && (
                      <button
                        onClick={() => retryJob(job)}
                        className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-sm"
                      >
                        Retry
                      </button>
                    )}
                  </div>

                  {/* Pipeline */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    {['download', 'extract', 'transcribe', 'translate', 'tts', 'merge'].map(
                      (step) => {
                        const current = [
                          'download',
                          'extract',
                          'transcribe',
                          'translate',
                          'tts',
                          'merge'
                        ]

                        const currentIndex = current.indexOf(job.step)
                        const stepIndex = current.indexOf(step)

                        let color = 'bg-slate-700 text-slate-400'

                        if (stepIndex < currentIndex) color = 'bg-green-600 text-white'

                        if (stepIndex === currentIndex && job.status === 'running')
                          color = 'bg-blue-600 text-white'

                        if (job.status === 'success') color = 'bg-green-600 text-white'

                        return (
                          <div key={step} className={`rounded-lg py-2 text-center ${color}`}>
                            {step}
                          </div>
                        )
                      }
                    )}
                  </div>

                  {/* Error */}
                  {job.error && <div className="mt-3 text-xs text-red-400">{job.error}</div>}
                </div>
              ))}
            </div>
          </div>
          <div className="bg-slate-900/80 backdrop-blur rounded-3xl border border-slate-800 p-6">
            <div className="bg-slate-800 rounded-2xl p-4 flex items-center gap-3 mb-4">
              <CheckCircle2 className="text-green-400" />
              <span>{status}</span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Yêu cầu phần mềm (Vui lòng tải đủ)</h2>
            </div>
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={refreshDependencies}
                disabled={checkingDeps}
                className="text-sm text-blue-400 hover:text-blue-300 disabled:opacity-50"
              >
                {checkingDeps ? 'Đang kiểm tra...' : 'Kiểm tra lại'}
              </button>
            </div>
            <div className="space-y-3">
              {dependencies.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center bg-slate-800 rounded-xl p-3"
                >
                  <div>
                    <div className="font-medium">{item.name}</div>

                    <div
                      className={`text-xs ${item.installed ? 'text-green-400' : 'text-red-400'}`}
                    >
                      {item.installed ? 'Oke' : 'Missing'}
                    </div>
                  </div>

                  {item.installed ? (
                    <CheckCircle2 className="text-green-400" size={18} />
                  ) : (
                    <button
                      onClick={() => handleDownloadDependency(item.id)}
                      disabled={item.downloading}
                      className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm disabled:opacity-50"
                    >
                      {item.downloading ? 'Đang cài...' : 'Download'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default App
