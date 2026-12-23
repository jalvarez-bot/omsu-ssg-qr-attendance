import { useEffect, useState } from 'react'
import { qrDataUrl } from '../utils/qr'

export function QrImage({ payload, size = 320, className }: { payload: string; size?: number; className?: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let live = true
    qrDataUrl(payload, size).then((u) => live && setSrc(u))
    return () => { live = false }
  }, [payload, size])
  return src ? <img src={src} alt="Student QR code" className={className} /> : <div className={className} />
}
