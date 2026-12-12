import { useEffect, useRef, useState } from 'react'
import { Camera, Check, CircleStop, RotateCcw, Video, X } from 'lucide-react'
import { validateAndPrepareMedia, type ValidatedMedia } from '../lib/media'

export default function MediaCapture({ onConfirm, onClose }: { onConfirm: (media: ValidatedMedia) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const [mode, setMode] = useState<'photo' | 'video'>('photo')
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [streaming, setStreaming] = useState(false)
  const [recording, setRecording] = useState(false)
  const [captured, setCaptured] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()) }, [])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  useEffect(() => {
    if (videoRef.current && streamRef.current && !captured) videoRef.current.srcObject = streamRef.current
  }, [streaming, captured])

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setStreaming(false)
  }

  async function startCamera(cameraFacing = facing) {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: cameraFacing }, width: { ideal: 1920 } }, audio: mode === 'video' })
      streamRef.current = stream
      setStreaming(true)
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
    } catch {
      setError('Não foi possível abrir a câmera. Verifique a permissão do navegador e tente novamente.')
    }
  }

  function resetCapture() {
    setCaptured(null); setPreview(''); setError('')
    if (streamRef.current) setStreaming(true)
  }

  async function capturePhoto() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth; canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
    if (blob) await prepare(new File([blob], `matos-foto-${Date.now()}.jpg`, { type: 'image/jpeg' }))
  }

  function startRecording() {
    const stream = streamRef.current
    if (!stream || !window.MediaRecorder) { setError('A gravação de vídeo não é compatível com este navegador.'); return }
    const mimeType = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((type) => MediaRecorder.isTypeSupported(type))
    if (!mimeType) { setError('Formato de gravação não compatível com este navegador.'); return }
    chunksRef.current = []
    const recorder = new MediaRecorder(stream, { mimeType })
    recorderRef.current = recorder
    recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data) }
    recorder.onstop = () => { void prepare(new File(chunksRef.current, `matos-video-${Date.now()}.${mimeType.includes('mp4') ? 'mp4' : 'webm'}`, { type: mimeType.split(';')[0] })) }
    recorder.start(500); setRecording(true)
    window.setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); setRecording(false) }, 60000)
  }

  async function prepare(file: File) {
    setBusy(true); setError('')
    try { const result = await validateAndPrepareMedia(file); setCaptured(result.file); setPreview(result.previewUrl); stopCamera() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível usar esta mídia.') }
    finally { setBusy(false) }
  }

  function confirm() {
    if (!captured) return
    onConfirm({ file: captured, previewUrl: preview, kind: captured.type.startsWith('video/') ? 'video' : 'image' })
    onClose()
  }

  return <div className="media-scrim" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="media-dialog" role="dialog" aria-modal="true" aria-labelledby="media-title"><header><div><span className="eyebrow dark-eyebrow">CAPTURA DE MÍDIA</span><h2 id="media-title">Registre o perfume</h2></div><button className="icon-button media-close" onClick={onClose} aria-label="Fechar"><X /></button></header>
    {!captured && <div className="capture-tabs"><button className={mode === 'photo' ? 'active' : ''} onClick={() => setMode('photo')}><Camera size={15} /> Foto</button><button className={mode === 'video' ? 'active' : ''} onClick={() => setMode('video')}><Video size={15} /> Vídeo</button>{streaming && <button className="camera-flip" onClick={() => { const next = facing === 'environment' ? 'user' : 'environment'; setFacing(next); stopCamera(); void startCamera(next) }}><RotateCcw size={14} /> {facing === 'environment' ? 'Traseira' : 'Frontal'}</button>}</div>}
    <div className="capture-stage">{captured ? (captured.type.startsWith('video/') ? <video src={preview} controls playsInline /> : <img src={preview} alt="Prévia da mídia capturada" />) : streaming ? <video ref={videoRef} autoPlay muted playsInline /> : <div className="capture-empty"><Camera size={29} /><span>Prévia da câmera aparecerá aqui</span></div>}</div>
    <p className="capture-limits">Imagens até 5 MB · vídeos até 25 MB · JPG, PNG, WebP, MP4 ou WebM</p>{error && <p className="capture-error" role="alert">{error}</p>}
    <div className="capture-actions">{captured ? <><button className="button capture-secondary" onClick={resetCapture}><RotateCcw size={15} /> Refazer</button><button className="button button-gold" onClick={confirm}><Check size={15} /> Usar mídia</button></> : <>{!streaming ? <button className="button button-gold" onClick={() => void startCamera()}><Camera size={15} /> Abrir câmera</button> : mode === 'photo' ? <button className="button button-gold" disabled={busy} onClick={() => void capturePhoto()}><Camera size={15} /> Tirar foto</button> : recording ? <button className="button capture-recording" onClick={() => { recorderRef.current?.stop(); setRecording(false) }}><CircleStop size={15} /> Parar gravação</button> : <button className="button button-gold" onClick={startRecording}><Video size={15} /> Gravar vídeo</button>}{streaming && <button className="button capture-secondary" onClick={stopCamera}>Fechar câmera</button>}</>}</div>
  </section></div>
}
