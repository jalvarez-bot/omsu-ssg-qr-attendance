import { useCallback, useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

/** Camera + jsQR decode loop. Calls onDecode with raw QR text. */
export function useQrCamera(onDecode: (text: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const raf = useRef(0)
  const cb = useRef(onDecode)
  cb.current = onDecode
  const [active, setActive] = useState(false)
  const [error, setError] = useState('')
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setActive(false)
  }, [])

  const start = useCallback(async (deviceId?: string) => {
    stop()
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) return setError('Camera is not supported in this browser. Use the hardware scanner input or the demo simulator.')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      const v = videoRef.current!
      v.srcObject = stream
      await v.play()
      setActive(true)
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'))
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      let last = 0
      const tick = (t: number) => {
        raf.current = requestAnimationFrame(tick)
        if (t - last < 120 || v.readyState < 2) return
        last = t
        const w = 480
        canvas.width = w
        canvas.height = Math.round((v.videoHeight / v.videoWidth) * w) || 360
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(img.data, img.width, img.height)
        if (code?.data) cb.current(code.data)
      }
      raf.current = requestAnimationFrame(tick)
    } catch (e) {
      const name = (e as DOMException).name
      setError(name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access in your browser, or use the hardware scanner input.' : name === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not be started.')
    }
  }, [stop])

  useEffect(() => stop, [stop])
  return { videoRef, active, error, devices, start, stop }
}
