let ctx: AudioContext | null = null
export function beep(tone: 'ok' | 'warn' | 'bad') {
  try {
    ctx ??= new AudioContext()
    const notes = { ok: [880, 1180], warn: [660, 660], bad: [220, 160] }[tone]
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      o.type = tone === 'bad' ? 'sawtooth' : 'sine'
      o.frequency.value = f
      g.gain.value = 0.08
      o.connect(g).connect(ctx!.destination)
      o.start(ctx!.currentTime + i * 0.14)
      o.stop(ctx!.currentTime + i * 0.14 + 0.12)
    })
  } catch { /* audio unsupported */ }
}
