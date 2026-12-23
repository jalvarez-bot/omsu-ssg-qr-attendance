import QRCode from 'qrcode'
import type { Student } from '../types'
import { sectionLabel } from './format'

// Prototype-only payload. Real signing (HMAC) must happen on the backend.
const mockToken = (id: string, v: number) => {
  let h = 7
  for (const ch of `${id}:${v}:ssg-demo`) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h.toString(36).toUpperCase().padStart(6, '0')
}

export const payloadFor = (s: Student) => `OMSU-SSG|v1|${s.id}|${mockToken(s.id, s.qrVersion)}`

export function parsePayload(raw: string): { id: string; token: string } | null {
  const p = raw.split('|')
  return p.length === 4 && p[0] === 'OMSU-SSG' && p[1] === 'v1' ? { id: p[2], token: p[3] } : null
}

export const isValidToken = (s: Student, token: string) => mockToken(s.id, s.qrVersion) === token

export const qrDataUrl = (payload: string, size = 320) =>
  QRCode.toDataURL(payload, { width: size, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1b1a23', light: '#ffffff' } })

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })

/** Printable PNG card: SSG logo, QR code, name and ID. */
export async function buildQrCardPng(s: Student): Promise<Blob> {
  const W = 640
  const H = 860
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#23222c'
  g.fillRect(0, 0, W, 110)
  try {
    const logo = await loadImg('/ssg-logo.png')
    g.drawImage(logo, 20, 10, 90, 90)
  } catch { /* logo optional */ }
  g.fillStyle = '#f7c85c'
  g.font = '700 30px Roboto Condensed, sans-serif'
  g.fillText('OMSU SSG – San Jose Campus', 126, 56)
  g.fillStyle = '#ecebf3'
  g.font = '500 20px Roboto, sans-serif'
  g.fillText('Attendance QR Card', 126, 86)
  const qr = await loadImg(await qrDataUrl(payloadFor(s), 520))
  g.drawImage(qr, 60, 150, 520, 520)
  g.fillStyle = '#1b1a23'
  g.textAlign = 'center'
  g.font = '700 38px Roboto Condensed, sans-serif'
  g.fillText(s.fullName, W / 2, 735, 580)
  g.font = '500 28px Roboto, sans-serif'
  g.fillText(s.id, W / 2, 780)
  g.fillStyle = '#6a6980'
  g.font = '500 24px Roboto, sans-serif'
  g.fillText(sectionLabel(s), W / 2, 820)
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}
