import { noteName, parseNote, transposePc, type Accidental } from './theory'

const SUFFIXES = [
  'madd9',
  'maj13',
  'maj11',
  'maj9',
  'maj7',
  'maj',
  'min7',
  'min',
  'm7b5',
  'm9',
  'm7',
  'm6',
  'm',
  'add11',
  'add9',
  'sus2',
  'sus4',
  '7sus4',
  '7sus2',
  'sus',
  'dim7',
  'dim',
  'aug',
  '13',
  '11',
  '9',
  '7',
  '6',
  '5',
  '°',
  '+',
  'ø',
]

export interface ParsedChord {
  root: string
  suffix: string
  bass?: string
}

export function parseChord(token: string): ParsedChord | null {
  const match = /^([A-G])(#|b)?(.*)$/.exec(token)
  if (!match) return null
  let rest = match[3]
  let bass: string | undefined
  const slash = rest.indexOf('/')
  if (slash !== -1) {
    bass = rest.slice(slash + 1)
    if (!/^([A-G])(#|b)?$/.test(bass)) return null
    rest = rest.slice(0, slash)
  }
  if (rest !== '' && !SUFFIXES.includes(rest)) return null
  return { root: match[1] + (match[2] ?? ''), suffix: rest, bass }
}

function formatChord(chord: ParsedChord, semitones: number, prefer: Accidental): string {
  const root = parseNote(chord.root)
  if (!root) return chord.root + chord.suffix
  let text = noteName(transposePc(root.pc, semitones), prefer) + chord.suffix
  if (chord.bass) {
    const bass = parseNote(chord.bass)
    if (bass) text += '/' + noteName(transposePc(bass.pc, semitones), prefer)
  }
  return text
}

function isSeparator(token: string): boolean {
  return token === '|' || token === '||' || token === '/'
}

export function isChordLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean)
  const chords = tokens.filter((token) => !isSeparator(token))
  return chords.length > 0 && chords.every((token) => parseChord(token) !== null)
}

// Keep the following lyric columns put when a name grows from G to G#.
function mapTokens(line: string, fn: (token: string) => string): string {
  let out = ''
  let index = 0
  while (index < line.length) {
    if (/\s/.test(line[index])) {
      out += line[index]
      index += 1
      continue
    }
    let end = index
    while (end < line.length && !/\s/.test(line[end])) end += 1
    const token = line.slice(index, end)
    const next = fn(token)
    const growth = next.length - token.length
    if (growth < 0) {
      const rest = line.slice(end)
      const pad = rest.trim() ? ' '.repeat(-growth) : ''
      out += next + pad
      index = end
      continue
    }
    let cursor = end
    let extra = growth
    while (extra > 0 && line[cursor] === ' ') {
      const next = line[cursor + 1]
      // Leave the single space that separates this chord from the next one.
      if (next != null && next !== ' ') break
      cursor += 1
      extra -= 1
    }
    out += next
    index = cursor
  }
  return out
}

function transposeLine(line: string, semitones: number, prefer: Accidental): string {
  if (isChordLine(line)) {
    return mapTokens(line, (token) => {
      if (isSeparator(token)) return token
      const chord = parseChord(token)
      return chord ? formatChord(chord, semitones, prefer) : token
    })
  }
  return line.replace(/\[([^\]]+)\]/g, (whole, inner: string) => {
    const chord = parseChord(inner.trim())
    if (!chord) return whole
    return `[${formatChord(chord, semitones, prefer)}]`
  })
}

export function transposeChart(text: string, semitones: number, prefer: Accidental): string {
  return text.split('\n').map((line) => transposeLine(line, semitones, prefer)).join('\n')
}

export function fingeredRoot(sounding: number, capo: number): number {
  return transposePc(sounding, -capo)
}
