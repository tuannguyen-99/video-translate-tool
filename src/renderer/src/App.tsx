import { useState } from 'react'
import { FolderOpen, Languages, Volume2, Download, Folder, CheckCircle2 } from 'lucide-react'
import { motion } from 'framer-motion'
const { ipcRenderer } = window.require('electron')
import { fixOverlap } from './utils/fixOverLap'
import { groupSegments } from './utils/groupSegments'
import { shouldSpeedUp } from './utils/shouldSpeedUp'

const App = () => {
  const [file, setFile] = useState('')
  const [output, setOutput] = useState('')
  const [segment, setSegment] = useState<any[]>([])
  const [outputAudio, setOutputAudio] = useState('')
  const [language, setLanguage] = useState('vi')
  const [mergeAudio, setMergeAudio] = useState('')
  const [srt, setSrt] = useState('')
  const [resultVideo, setResultVideo] = useState([])
  // const [removeAudio, setRemoveAudio] = useState(false)

  const [status, setStatus] = useState('Chưa xử lý')

  const [text, setText] = useState('')
  const [url, setUrl] = useState('')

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

        console.log('target:', updated[i].end - updated[i].start, 'tts:', duration)

        const target = updated[i].end - updated[i].start

        if (shouldSpeedUp(target, duration)) {
          const speed = duration / target

          const fixedPath = `${output}\\tts_fixed_${i}.wav`

          await window.api.speedUpAudio(updated[i].audioPath, fixedPath, speed)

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
      const finalOutput = `${output}\\finalVideo.mp4`
      const finalVideo = await window.api.replaceAudio(file, mergeAudio, srt, finalOutput)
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
        .split('\n')
        .map((v) => v.trim())
        .filter(Boolean)

      console.log('urls', urls)

      const results: any[] = []

      for (const url of urls) {
        const file = await window.api.downloadVideo(url, `${output}\\${Date.now()}.mp4`)
        console.log('Downloaded file:', file)
        if (file) {
          results.push({
            url,
            success: true,
            file
          })
        } else {
          results.push({
            url,
            success: false,
            error: 'error'
          })
        }
      }
      console.log('Download results:', results)

      setTimeout(() => {
        setStatus('Download Video thành công')
      }, 2000)
    } catch (err) {
      setStatus('Download Video Thất bại')
      console.log('Downloaded error:', err)
    }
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

        <div className="grid lg:grid-cols-2 gap-6 h-[calc(100vh-140px)]">
          <div className="bg-slate-900/80 backdrop-blur rounded-3xl p-6 border border-slate-800 h-full gap-4">
            <h2 className="text-xl font-semibold mb-6">Input</h2>

            <div className="space-y-5">
              <textarea
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Nhập url video phân cách bằng dấu , "
                className="w-full h-72 bg-slate-800 rounded-2xl p-4 outline-none resize-none"
              />

              <button
                onClick={onPressDownload}
                className="w-full bg-purple-600 hover:bg-purple-500 transition rounded-2xl py-4 font-medium"
              >
                Download
              </button>

              <button
                onClick={selectFile}
                className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 transition rounded-2xl py-4 "
              >
                <FolderOpen />
                Chọn File
              </button>

              <div className="bg-slate-800 rounded-2xl p-4 text-sm break-all">
                {file || 'Chưa chọn file'}
              </div>

              <button
                onClick={selectFolder}
                className="w-full bg-slate-800 hover:bg-slate-700 transition rounded-2xl py-4 flex items-center justify-center gap-3"
              >
                <Folder />
                Chọn thư mục lưu
              </button>

              <div className="bg-slate-800 rounded-2xl p-4 break-all text-sm">
                {output || 'Chưa chọn thư mục'}
              </div>

              <button onClick={handleExtractAudio} className="bg-blue-600 px-4 py-3 rounded-xl">
                Tách Audio
              </button>

              <div>
                <label className="block mb-2 text-slate-300">Ngôn ngữ</label>

                <div className="relative">
                  <Languages className="absolute left-4 top-4 text-slate-400" size={18} />

                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-slate-800 rounded-2xl py-4 pl-12 pr-4 outline-none"
                  >
                    <option value="vi">Tiếng Việt</option>

                    <option value="en">English</option>
                  </select>
                </div>
              </div>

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
              </button>
            </div>
          </div>

          <div className="bg-slate-900/80 backdrop-blur rounded-3xl p-6 border border-slate-800 h-full">
            <h2 className="text-xl font-semibold mb-6">Output</h2>

            <div className="space-y-5">
              <div className="bg-slate-800 rounded-2xl p-4 flex items-center gap-3">
                <CheckCircle2 className="text-green-400" />

                <span>{status}</span>
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Text sau khi dịch..."
                className="w-full h-72 bg-slate-800 rounded-2xl p-4 outline-none resize-none"
              />

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={exportFile}
                  className="bg-orange-600 hover:bg-orange-500 transition rounded-2xl py-4 flex items-center justify-center gap-3"
                >
                  <Download />
                  Xuất file
                </button>

                <button
                  onClick={openFolder}
                  className="bg-slate-700 hover:bg-slate-600 transition rounded-2xl py-4"
                >
                  Mở thư mục
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default App
