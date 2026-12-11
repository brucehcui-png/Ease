import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import IconButton from './IconButton'
import './CameraSheet.css'

type Status = 'starting' | 'live' | 'preview' | 'unavailable'

/** True where the browser can show a live camera (HTTPS or localhost, any modern phone). */
const canUseLiveCamera = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext

/**
 * Full-screen camera inside the app: live viewfinder, shutter, flip
 * front/back, then "Retake" or "Use photo". Works in Safari (iPhone, also
 * when installed to the home screen), Chrome/Samsung Internet (Android) and
 * desktop webcams. If the camera can't be opened (permission denied, no
 * camera), it offers the phone's own photo picker instead.
 */
export default function CameraSheet({ title, hint, guide, corners, onCapture, onCancel }: {
  title: string
  /** A line of instructions under the title, e.g. what to photograph. */
  hint?: string
  /** An outline drawn over the live view to line the photo up with. */
  guide?: string | null
  /** Corner marks showing the area to fill, when there's no outline to follow. */
  corners?: boolean
  onCapture: (file: File) => Promise<void>
  onCancel: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [status, setStatus] = useState<Status>('starting')
  const [problem, setProblem] = useState<string | null>(null)
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [canFlip, setCanFlip] = useState(false)

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null }

  // Open (or reopen, after flipping) the camera.
  useEffect(() => {
    if (shot) return
    let cancelled = false
    if (!canUseLiveCamera()) {
      setStatus('unavailable')
      setProblem('This browser can’t open the camera here.')
      return
    }
    setStatus('starting')
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1920 } },
      audio: false,
    }).then(async s => {
      if (cancelled) { s.getTracks().forEach(t => t.stop()); return }
      stop()
      stream.current = s
      const v = video.current!
      v.srcObject = s
      await v.play().catch(() => {})
      setStatus('live')
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput')
      if (!cancelled) setCanFlip(cams.length > 1)
    }).catch((e: DOMException) => {
      if (cancelled) return
      setStatus('unavailable')
      setProblem(e.name === 'NotAllowedError'
        ? 'Camera access is turned off. Allow it in your browser or phone settings, or choose a photo instead.'
        : 'Couldn’t find a camera. You can choose a photo instead.')
    })
    return () => { cancelled = true; stop() }
  }, [facing, shot])

  // Release the camera and the preview image when the sheet closes.
  useEffect(() => () => { stop() }, [])
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url) }, [shot])

  // Escape closes, like the ✕.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onCancel])

  const takePhoto = useCallback(async () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    const g = canvas.getContext('2d')!
    // The front camera preview is mirrored; save the photo the same way the user saw it.
    if (facing === 'user') { g.translate(canvas.width, 0); g.scale(-1, 1) }
    g.drawImage(v, 0, 0)
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.9))
    if (!blob) return
    stop()
    setStatus('preview')
    setShot({ blob, url: URL.createObjectURL(blob) })
  }, [facing])

  async function save(file: File) {
    setSaving(true)
    setProblem(null)
    try { await onCapture(file) }
    catch { setProblem('Couldn’t save that photo. Try again.'); setSaving(false) }
  }

  function onPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) save(file)
  }

  // Rendered at the top of the page so it covers the whole screen, whatever opened it.
  return createPortal(
    <div className="camera" role="dialog" aria-modal="true" aria-label={title}>
      <div className="camera__top">
        <IconButton icon="close" label="Close camera" inverted onClick={onCancel} />
        <p className="camera__title">{title}</p>
        {canFlip && status === 'live'
          ? <IconButton icon="flip" label="Switch camera"
              onClick={() => setFacing(f => (f === 'environment' ? 'user' : 'environment'))} />
          : <span className="camera__spacer" />}
      </div>

      {hint && <p className="camera__hint">{hint}</p>}

      <div className="camera__frame">
        <video ref={video} className={`camera__video${facing === 'user' ? ' is-mirrored' : ''}`}
          playsInline muted autoPlay hidden={status !== 'live' && status !== 'starting'} />
        {guide && (status === 'live' || status === 'starting') && (
          <img className="camera__guide" src={guide} alt="" />
        )}
        {corners && (status === 'live' || status === 'starting') && (
          <div className="camera__corners" aria-hidden="true"><span /><span /><span /><span /></div>
        )}
        {shot && <img className="camera__shot" src={shot.url} alt="The photo you just took" />}
        {status === 'starting' && <p className="camera__note">Opening camera…</p>}
        {status === 'unavailable' && <p className="camera__note">{problem}</p>}
      </div>

      {problem && status !== 'unavailable' && <p className="camera__error" role="alert">{problem}</p>}

      <div className="camera__controls">
        {status === 'preview' && shot ? (
          <>
            <button className="camera__pill camera__pill--ghost" disabled={saving}
              onClick={() => { setShot(null); setProblem(null) }}>Retake</button>
            <button className="camera__pill" disabled={saving}
              onClick={() => save(new File([shot.blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' }))}>
              {saving ? 'Saving…' : 'Use photo'}
            </button>
          </>
        ) : status === 'unavailable' ? (
          <button className="camera__pill" disabled={saving} onClick={() => picker.current?.click()}>
            {saving ? 'Saving…' : 'Choose a photo'}
          </button>
        ) : (
          <>
            <button className="camera__library" onClick={() => picker.current?.click()}>Library</button>
            <button className="camera__shutter" aria-label="Take photo" disabled={status !== 'live'} onClick={takePhoto} />
            <span className="camera__library" aria-hidden="true" />
          </>
        )}
      </div>

      {/* Fallback / "Library": the phone's own picker, which can also take a photo. */}
      <input ref={picker} type="file" accept="image/*" hidden onChange={onPicked} />
    </div>,
    document.body,
  )
}
