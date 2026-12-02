import type { Barre, Voicing } from './voicing'

const LEFT = 36
const RIGHT = 14
const TOP = 28
const DX = 18
const DY = 22
const DOT = 7

function esc(text: string): string {
  return text.replace(/[&<>"]/g, (ch) => {
    if (ch === '&') return '&amp;'
    if (ch === '<') return '&lt;'
    if (ch === '>') return '&gt;'
    return '&quot;'
  })
}

function fingers(frets: number[], barre?: Barre): number[] {
  const assigned = frets.map(() => 0)
  let next = 1
  if (barre && barre.fret > 0) {
    frets.forEach((fret, index) => {
      if (fret === barre.fret && index >= barre.from && index <= barre.to) assigned[index] = 1
    })
    next = 2
  }

  // Same finger only when the strings actually touch. Open G's two 3rd-fret
  // notes are not one finger.
  const pending = frets
    .map((fret, index) => ({ fret, index }))
    .filter((note) => note.fret > 0 && assigned[note.index] === 0)
    .sort((a, b) => a.fret - b.fret || a.index - b.index)

  for (const note of pending) {
    const left = note.index > 0 ? note.index - 1 : -1
    if (left >= 0 && frets[left] === note.fret && assigned[left] > 0) {
      assigned[note.index] = assigned[left]
      continue
    }
    assigned[note.index] = Math.min(4, next)
    if (next < 4) next += 1
  }
  return assigned
}

function covered(index: number, fret: number, barre?: Barre): boolean {
  return !!barre && fret === barre.fret && index >= barre.from && index <= barre.to
}

export function diagramSvg(voicing: Voicing, title: string): string {
  const frets = voicing.frets
  const count = frets.length
  const fretted = frets.filter((fret) => fret > 0)
  const min = fretted.length ? Math.min(...fretted) : 1
  const max = fretted.length ? Math.max(...fretted) : min
  const start = frets.some((fret) => fret === 0) || min <= 1 ? 1 : min
  const spaces = Math.max(4, max - start + 1)
  const width = LEFT + DX * (count - 1) + RIGHT
  const height = TOP + DY * spaces + 10
  const x = (string: number) => LEFT + string * DX
  const rightEdge = x(count - 1)
  const finger = fingers(frets, voicing.barre)
  const parts: string[] = []

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" class="diagram" role="img" aria-label="${esc(title)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
  )
  parts.push(`<title>${esc(title)}</title>`)

  for (let string = 0; string < count; string++) {
    const fret = frets[string]
    if (fret === 0) {
      parts.push(`<text class="marker" x="${x(string)}" y="16" text-anchor="middle">o</text>`)
    } else if (fret < 0) {
      parts.push(`<text class="marker" x="${x(string)}" y="16" text-anchor="middle">x</text>`)
    }
  }

  parts.push('<g class="grid" shape-rendering="crispEdges">')
  for (let string = 0; string < count; string++) {
    parts.push(
      `<line x1="${x(string)}" y1="${TOP}" x2="${x(string)}" y2="${TOP + spaces * DY}" />`,
    )
  }
  for (let space = 0; space <= spaces; space++) {
    const y = TOP + space * DY
    const nut = space === 0 && start === 1
    parts.push(
      `<line class="${nut ? 'nut' : 'fret'}" x1="${LEFT}" y1="${y}" x2="${rightEdge}" y2="${y}" />`,
    )
  }
  parts.push('</g>')

  if (start > 1) {
    parts.push(
      `<text class="base" x="2" y="${TOP + DY * 0.62}">${start}fr</text>`,
    )
  }

  const barre = voicing.barre
  if (barre && barre.fret >= start && barre.fret < start + spaces) {
    const y = TOP + (barre.fret - start + 0.5) * DY
    const x1 = x(barre.from)
    const x2 = x(barre.to)
    parts.push(
      `<rect class="barre" x="${x1}" y="${y - 5}" width="${x2 - x1}" height="10" rx="5" />`,
    )
  }

  frets.forEach((fret, index) => {
    if (fret <= 0 || fret < start || fret >= start + spaces) return
    if (covered(index, fret, barre)) return
    const cx = x(index)
    const cy = TOP + (fret - start + 0.5) * DY
    parts.push(`<circle class="dot" cx="${cx}" cy="${cy}" r="${DOT}" />`)
    const n = finger[index]
    if (n) parts.push(`<text class="finger" x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central">${n}</text>`)
  })

  parts.push('</svg>')
  return parts.join('')
}
