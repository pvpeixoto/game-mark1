/**
 * All sound is synthesised with the Web Audio API: no audio files.
 * The context is created on the first user gesture (browser autoplay rules).
 */
type Sfx = 'key' | 'boot' | 'notify' | 'fail' | 'success' | 'glitch' | 'click' | 'levelup' | 'alarm'

class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private ambient: { stop: () => void } | null = null
  private muted = false
  private lastKey = 0

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.55
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setMuted(m: boolean) {
    this.muted = m
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05)
  }

  private noiseBuffer(seconds: number, brown = false) {
    const ctx = this.ctx!
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1
      if (brown) {
        last = (last + 0.02 * w) / 1.02
        d[i] = last * 3.5
      } else d[i] = w
    }
    return buf
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.2, endFreq?: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, start)
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(gain, start + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    o.connect(g).connect(this.master!)
    o.start(start)
    o.stop(start + dur + 0.02)
  }

  private burst(start: number, dur: number, freq: number, q: number, gain: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(dur)
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, start)
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    src.connect(f).connect(g).connect(this.master!)
    src.start(start)
  }

  play(s: Sfx) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    switch (s) {
      case 'key': {
        const now = performance.now()
        if (now - this.lastKey < 28) return
        this.lastKey = now
        this.burst(t, 0.035, 1800 + Math.random() * 1600, 4, 0.12)
        break
      }
      case 'click':
        this.tone(1400, t, 0.05, 'square', 0.04)
        break
      case 'boot':
        this.tone(80, t, 1.2, 'sawtooth', 0.06, 320)
        this.tone(440, t + 0.9, 0.12, 'sine', 0.12)
        this.tone(660, t + 1.05, 0.12, 'sine', 0.12)
        this.tone(880, t + 1.2, 0.3, 'sine', 0.12)
        break
      case 'notify':
        this.tone(880, t, 0.09, 'triangle', 0.12)
        this.tone(1320, t + 0.08, 0.14, 'triangle', 0.1)
        break
      case 'success':
        ;[523, 659, 784, 1046].forEach((f, i) => this.tone(f, t + i * 0.08, 0.35, 'triangle', 0.12))
        this.tone(130, t, 0.8, 'sine', 0.15, 260)
        break
      case 'levelup':
        ;[392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, t + i * 0.06, 0.4, 'square', 0.05))
        break
      case 'fail':
        this.tone(140, t, 0.5, 'sawtooth', 0.12, 55)
        this.tone(147, t, 0.5, 'square', 0.05, 60)
        this.burst(t, 0.25, 600, 1, 0.2)
        break
      case 'alarm':
        for (let i = 0; i < 3; i++) this.tone(740, t + i * 0.22, 0.14, 'square', 0.06, 520)
        break
      case 'glitch':
        for (let i = 0; i < 5; i++) this.burst(t + i * 0.03 + Math.random() * 0.02, 0.03, 300 + Math.random() * 4000, 8, 0.15)
        break
    }
  }

  /** Cave ambience: brown-noise wind, electrical hum and the odd water drip. */
  startAmbient() {
    if (!this.ctx || this.ambient) return
    const ctx = this.ctx
    const out = ctx.createGain()
    out.gain.value = 0
    out.gain.setTargetAtTime(1, ctx.currentTime, 2)
    out.connect(this.master!)

    const wind = ctx.createBufferSource()
    wind.buffer = this.noiseBuffer(6, true)
    wind.loop = true
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 380
    const wg = ctx.createGain()
    wg.gain.value = 0.22
    wind.connect(lp).connect(wg).connect(out)
    wind.start()

    const hum = ctx.createOscillator()
    hum.type = 'sawtooth'
    hum.frequency.value = 50
    const hf = ctx.createBiquadFilter()
    hf.type = 'lowpass'
    hf.frequency.value = 160
    const hg = ctx.createGain()
    hg.gain.value = 0.018
    hum.connect(hf).connect(hg).connect(out)
    hum.start()

    let alive = true
    const drip = () => {
      if (!alive || !this.ctx) return
      if (!this.muted) {
        const t = ctx.currentTime
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.frequency.setValueAtTime(1400 + Math.random() * 900, t)
        o.frequency.exponentialRampToValueAtTime(500, t + 0.09)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.03, t + 0.005)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
        o.connect(g).connect(out)
        o.start(t)
        o.stop(t + 0.15)
      }
      window.setTimeout(drip, 2500 + Math.random() * 7000)
    }
    window.setTimeout(drip, 1500)

    this.ambient = {
      stop: () => {
        alive = false
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.5)
        window.setTimeout(() => {
          wind.stop()
          hum.stop()
          out.disconnect()
        }, 2000)
      },
    }
  }

  stopAmbient() {
    this.ambient?.stop()
    this.ambient = null
  }
}

export const audio = new AudioEngine()
