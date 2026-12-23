import { useEffect, useRef, useState } from 'react'
import { CameraOff, Check, Clock, Shuffle, X } from 'lucide-react'
import { useQrCamera } from '../hooks/useQrCamera'
import { useStore } from '../store/AppStore'
import type { ScanKind, ScanMode, ScanResult } from '../types'
import { beep } from '../utils/beep'
import { cx, fmtTime, sectionLabel } from '../utils/format'
import { payloadFor } from '../utils/qr'

type Tone = 'ok' | 'warn' | 'bad'
const info: Record<ScanKind, { tone: Tone; line: string }> = {
  'in-ok': { tone: 'ok', line: 'Checked in' },
  'out-ok': { tone: 'ok', line: 'Checked out' },
  'duplicate-in': { tone: 'warn', line: 'Already checked in' },
  'already-out': { tone: 'warn', line: 'Already checked out' },
  'no-checkin': { tone: 'bad', line: 'No check-in found' },
  invalid: { tone: 'bad', line: 'QR code not recognized' },
}
const toneCls: Record<Tone, string> = { ok: 'bg-emerald-500', warn: 'bg-yellow-400', bad: 'bg-red-500' }
const SHOW_MS = 2600

function NameCard({ r }: { r: ScanResult }) {
  const { tone, line } = info[r.kind]
  const Icon = tone === 'ok' ? Check : tone === 'warn' ? Clock : X
  return (
    <div role="status" aria-live="assertive" className="absolute inset-0 z-10 flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center" style={{ animation: 'fadeIn .2s ease-out' }}>
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-ink-800 text-center shadow-2xl" style={{ animation: 'rise .35s cubic-bezier(.2,.9,.3,1.2)' }}>
        <div className="px-6 pb-6 pt-7">
          <div className={cx('mx-auto flex size-14 items-center justify-center rounded-full text-ink-950', toneCls[tone])}><Icon className="size-8" strokeWidth={3} /></div>
          <p className="mt-4 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">{r.student?.fullName ?? 'Unknown'}</p>
          {r.student && <p className="mt-1 text-sm text-mute">{sectionLabel(r.student)}</p>}
          <p className={cx('mt-3 text-sm font-bold uppercase tracking-widest', tone === 'ok' ? 'text-emerald-300' : tone === 'warn' ? 'text-yellow-300' : 'text-red-300')}>{line} · {fmtTime(r.at)}</p>
        </div>
        <div className={cx('h-1.5 origin-left', toneCls[tone])} style={{ animation: `shrink ${SHOW_MS}ms linear forwards` }} />
      </div>
    </div>
  )
}

export function Scan({ mode }: { mode: ScanMode }) {
  const { processScan, students } = useStore()
  const [result, setResult] = useState<ScanResult | null>(null)
  const timer = useRef<number>(0)
  const last = useRef({ text: '', t: 0 })
  const busy = useRef(false)
  const isIn = mode === 'in'

  const handle = (text: string) => {
    const now = Date.now()
    if (busy.current || (last.current.text === text && now - last.current.t < 4000)) return
    last.current = { text, t: now }
    busy.current = true
    const r = processScan(text, mode)
    beep(info[r.kind].tone === 'ok' ? 'ok' : info[r.kind].tone === 'warn' ? 'warn' : 'bad')
    setResult(r)
    timer.current = window.setTimeout(() => { setResult(null); busy.current = false }, SHOW_MS)
  }
  const cam = useQrCamera(handle)
  const { start } = cam
  useEffect(() => { start(); return () => clearTimeout(timer.current) }, [mode, start])

  const accent = isIn ? 'border-emerald-400' : 'border-orange-400'
  return (
    <div className="mx-auto max-w-xl text-center">
      <h1 className="font-display text-3xl font-bold text-gold-400 sm:text-4xl">{isIn ? 'Check-In' : 'Check-Out'}</h1>
      <p className="mt-1 text-sm text-mute">Hold the student's QR code in front of the camera</p>

      <div className={cx('relative mt-6 aspect-square overflow-hidden rounded-3xl border-4 bg-ink-950', accent)}>
        <video ref={cam.videoRef} playsInline muted className={cx('size-full object-cover', !cam.active && 'hidden')} />
        {!cam.active && (
          <div className="flex size-full flex-col items-center justify-center gap-3 p-6">
            <CameraOff className="size-12 text-ink-500" />
            <p className="max-w-xs text-sm text-mute">{cam.error || 'Starting camera…'}</p>
            {cam.error && <button onClick={() => cam.start()} className="rounded-xl border-2 border-gold-400 px-4 py-2 text-sm font-bold text-gold-400 hover:bg-gold-400/10">Try again</button>}
          </div>
        )}
        {cam.active && !result && (
          <>
            <div className="pointer-events-none absolute inset-[15%] rounded-2xl border-2 border-white/70" />
            <div className={cx('pointer-events-none absolute inset-x-[15%] h-0.5 shadow-[0_0_12px]', isIn ? 'bg-emerald-400 shadow-emerald-400' : 'bg-orange-400 shadow-orange-400')} style={{ animation: 'scanline 1.8s ease-in-out infinite alternate' }} />
          </>
        )}
        {result && <NameCard r={result} />}
      </div>

      {/* Prototype helper for devices without a camera */}
      {import.meta.env.DEV && <button onClick={() => { const s = students[Math.floor(Math.random() * students.length)]; last.current = { text: '', t: 0 }; if (s) handle(payloadFor(s)) }}
        className="mt-4 inline-flex items-center gap-2 text-xs text-mute hover:text-gold-400"><Shuffle className="size-3.5" />Simulate a scan (demo)</button>}
    </div>
  )
}
