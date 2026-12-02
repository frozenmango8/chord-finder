export const QUALITIES = [
  'maj',
  'min',
  '7',
  'maj7',
  'm7',
  'sus2',
  'sus4',
  'dim',
  'aug',
  'add9',
] as const

export type Quality = (typeof QUALITIES)[number]

export type Accidental = 'sharp' | 'flat'

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
const NATURAL = [0, 2, 4, 5, 7, 9, 11]

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

// Semitone steps, and how many letters up the root each tone sits.
const SPELLING: Record<Quality, { steps: number[]; letters: number[] }> = {
  maj: { steps: [0, 4, 7], letters: [0, 2, 4] },
  min: { steps: [0, 3, 7], letters: [0, 2, 4] },
  '7': { steps: [0, 4, 7, 10], letters: [0, 2, 4, 6] },
  maj7: { steps: [0, 4, 7, 11], letters: [0, 2, 4, 6] },
  m7: { steps: [0, 3, 7, 10], letters: [0, 2, 4, 6] },
  sus2: { steps: [0, 2, 7], letters: [0, 1, 4] },
  sus4: { steps: [0, 5, 7], letters: [0, 3, 4] },
  dim: { steps: [0, 3, 6], letters: [0, 2, 4] },
  aug: { steps: [0, 4, 8], letters: [0, 2, 4] },
  add9: { steps: [0, 2, 4, 7], letters: [0, 1, 2, 4] },
}

export const QUALITY_SUFFIX: Record<Quality, string> = {
  maj: '',
  min: 'm',
  '7': '7',
  maj7: 'maj7',
  m7: 'm7',
  sus2: 'sus2',
  sus4: 'sus4',
  dim: 'dim',
  aug: 'aug',
  add9: 'add9',
}

export const QUALITY_LABEL: Record<Quality, string> = {
  maj: 'Major',
  min: 'Minor',
  '7': '7',
  maj7: 'maj7',
  m7: 'm7',
  sus2: 'sus2',
  sus4: 'sus4',
  dim: 'dim',
  aug: 'aug',
  add9: 'add9',
}

export interface ParsedNote {
  pc: number
  letter: number
}

export function parseNote(name: string): ParsedNote | null {
  const match = /^([A-G])(#|b|##|bb)?$/.exec(name)
  if (!match) return null
  const letter = LETTERS.indexOf(match[1] as (typeof LETTERS)[number])
  const acc = match[2] ?? ''
  const shift = acc === '#' ? 1 : acc === '##' ? 2 : acc === 'b' ? -1 : acc === 'bb' ? -2 : 0
  return { pc: (NATURAL[letter] + shift + 12) % 12, letter }
}

export function noteName(pc: number, prefer: Accidental): string {
  const index = ((pc % 12) + 12) % 12
  return (prefer === 'flat' ? FLATS : SHARPS)[index]
}

export function transposePc(pc: number, semitones: number): number {
  return (((pc + semitones) % 12) + 12) % 12
}

export function chordTones(rootPc: number, quality: Quality): number[] {
  return SPELLING[quality].steps.map((step) => (rootPc + step) % 12)
}

// Fifths can be dropped in a 7th grip. add9 still needs the 9th and the 3rd.
export function requiredIntervals(quality: Quality): number[] {
  const steps = SPELLING[quality].steps
  if (quality === '7' || quality === 'maj7' || quality === 'm7') {
    return [steps[0], steps[1], steps[3]]
  }
  if (quality === 'add9') return [0, 2, 4]
  return [...steps]
}

function nameOnLetter(pc: number, letter: number): string {
  let delta = pc - NATURAL[letter]
  if (delta > 6) delta -= 12
  if (delta < -6) delta += 12
  const base = LETTERS[letter]
  if (delta === 0) return base
  if (delta === 1) return base + '#'
  if (delta === -1) return base + 'b'
  if (delta === 2) return base + '##'
  if (delta === -2) return base + 'bb'
  return noteName(pc, delta < 0 ? 'flat' : 'sharp')
}

export function spellChord(root: string, quality: Quality): string[] {
  const parsed = parseNote(root)
  if (!parsed) throw new Error(`unknown note ${root}`)
  const { steps, letters } = SPELLING[quality]
  return steps.map((step, i) => {
    const pc = (parsed.pc + step) % 12
    const letter = (parsed.letter + letters[i]) % 7
    return nameOnLetter(pc, letter)
  })
}

export function chordSymbol(root: string, quality: Quality): string {
  return root + QUALITY_SUFFIX[quality]
}
