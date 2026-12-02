let ctx: AudioContext | null = null
const playing: OscillatorNode[] = []

function context(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function silence(when: number) {
  for (const osc of playing) {
    try {
      osc.stop(when)
    } catch {
      // Already stopped.
    }
  }
  playing.length = 0
}

function pluck(audio: AudioContext, freq: number, when: number, peak: number) {
  const osc = audio.createOscillator()
  const filter = audio.createBiquadFilter()
  const gain = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(freq, when)
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(Math.min(freq * 7, 5000), when)
  filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 120), when + 0.4)
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.35)
  osc.connect(filter)
  filter.connect(gain)
  gain.connect(audio.destination)
  osc.start(when)
  osc.stop(when + 1.4)
  playing.push(osc)
}

export function strum(midi: number[], capo = 0) {
  if (midi.length === 0) return
  const audio = context()
  const now = audio.currentTime + 0.02
  silence(now)
  const peak = Math.min(0.2, 0.7 / midi.length)
  midi.forEach((note, index) => {
    const freq = 440 * 2 ** ((note + capo - 69) / 12)
    pluck(audio, freq, now + index * 0.03, peak)
  })
}
