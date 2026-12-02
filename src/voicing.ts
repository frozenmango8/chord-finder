import { FORMS, INSTRUMENTS, type Form, type InstrumentId } from './forms'
import { chordTones, requiredIntervals, type Quality } from './theory'

export interface Barre {
  fret: number
  from: number
  to: number
}

export interface Voicing {
  instrument: InstrumentId
  quality: Quality
  label: string
  frets: number[]
  barre?: Barre
  midi: number[]
}

function fingersNeeded(frets: number[], barre?: Barre): number {
  let fingers = 0
  const covered = new Set<number>()
  if (barre && barre.fret > 0) {
    fingers += 1
    for (let s = barre.from; s <= barre.to; s++) {
      if (frets[s] === barre.fret) covered.add(s)
    }
  }
  const groups = new Map<number, number[]>()
  frets.forEach((fret, index) => {
    if (fret > 0 && !covered.has(index)) {
      const group = groups.get(fret) ?? []
      group.push(index)
      groups.set(fret, group)
    }
  })
  for (const strings of groups.values()) {
    const sorted = [...strings].sort((a, b) => a - b)
    let runs = 1
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] !== sorted[i - 1] + 1) runs += 1
    }
    fingers += runs
  }
  return fingers
}

function score(frets: number[]): number {
  const fretted = frets.filter((fret) => fret > 0)
  const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0
  const open = frets.some((fret) => fret === 0)
  const position = open || fretted.length === 0 ? 0 : Math.min(...fretted)
  const mutes = frets.filter((fret) => fret < 0).length
  return position * 10 + mutes * 8 + span * 2
}

function labelFor(label: string, frets: number[]): string {
  const fretted = frets.filter((fret) => fret > 0)
  if (!fretted.length || frets.some((fret) => fret === 0)) return label
  return `${label}, fret ${Math.min(...fretted)}`
}

function place(form: Form, base: number, rootPc: number): Voicing | null {
  const tuning = INSTRUMENTS[form.instrument]
  const rootFret = form.frets[form.rootString]
  const sounded = (tuning.open[form.rootString] + rootFret + base) % 12
  if (sounded !== rootPc) return null

  const frets = form.frets.map((fret) => (fret < 0 ? -1 : fret + base))
  if (frets.some((fret) => fret > 12)) return null
  if (frets.filter((fret) => fret >= 0).length < 3) return null

  const fretted = frets.filter((fret) => fret > 0)
  if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 4) return null

  const barre =
    form.barre && base > 0
      ? { fret: base, from: form.barre.from, to: form.barre.to }
      : undefined
  if (fingersNeeded(frets, barre) > 4) return null

  const soundedPcs: number[] = []
  const midi: number[] = []
  frets.forEach((fret, index) => {
    if (fret < 0) return
    soundedPcs.push((tuning.open[index] + fret) % 12)
    midi.push(tuning.midi[index] + fret)
  })

  const allowed = chordTones(rootPc, form.quality)
  if (soundedPcs.some((pc) => !allowed.includes(pc))) return null
  const needed = requiredIntervals(form.quality).map((step) => (rootPc + step) % 12)
  if (needed.some((pc) => !soundedPcs.includes(pc))) return null

  return {
    instrument: form.instrument,
    quality: form.quality,
    label: labelFor(form.label, frets),
    frets,
    barre,
    midi,
  }
}

export function voicingsFor(
  instrument: InstrumentId,
  rootPc: number,
  quality: Quality,
  limit = 3,
): Voicing[] {
  const found: Voicing[] = []
  const seen = new Set<string>()

  for (const form of FORMS) {
    if (form.instrument !== instrument || form.quality !== quality) continue
    const bases = form.slide ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [0]
    for (const base of bases) {
      const voicing = place(form, base, rootPc)
      if (!voicing) continue
      const key = voicing.frets.join(',')
      if (seen.has(key)) continue
      seen.add(key)
      found.push(voicing)
    }
  }

  found.sort((a, b) => score(a.frets) - score(b.frets) || a.label.localeCompare(b.label))
  return found.slice(0, limit)
}
