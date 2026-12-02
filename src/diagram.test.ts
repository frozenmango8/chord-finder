import { describe, expect, it } from 'vitest'
import { diagramSvg } from './diagram'
import { parseNote } from './theory'
import { voicingsFor } from './voicing'

function pattern(frets: number[]): string {
  return frets.map((fret) => (fret < 0 ? 'x' : String(fret))).join('')
}

describe('diagramSvg', () => {
  it('marks open strings and skips the barre on open E', () => {
    const e = voicingsFor('guitar', parseNote('E')!.pc, 'maj')[0]
    const svg = diagramSvg(e, 'Guitar E')
    expect(svg).toContain('role="img"')
    expect(svg).toContain('aria-label="Guitar E"')
    expect(svg).toContain('>o<')
    expect(svg).not.toContain('class="barre"')
    expect(svg).toContain('>1<')
  })

  it('draws a nut for F and a fret number once the nut is off the chart', () => {
    const f = voicingsFor('guitar', parseNote('F')!.pc, 'maj', 6).find(
      (voicing) => pattern(voicing.frets) === '133211',
    )
    expect(f).toBeTruthy()
    const fSvg = diagramSvg(f!, 'Guitar F')
    expect(fSvg).toContain('class="barre"')
    expect(fSvg).toContain('class="nut"')
    expect(fSvg).not.toContain('>o<')

    const g = voicingsFor('guitar', parseNote('G')!.pc, 'maj', 6).find(
      (voicing) => pattern(voicing.frets) === '355433',
    )
    expect(g).toBeTruthy()
    expect(diagramSvg(g!, 'Guitar G')).toContain('>3fr<')
  })

  it('gives open G a separate finger for each end of the chord', () => {
    const g = voicingsFor('guitar', parseNote('G')!.pc, 'maj', 6).find(
      (voicing) => pattern(voicing.frets) === '320003',
    )
    expect(g).toBeTruthy()
    const nums = [...diagramSvg(g!, 'Guitar G').matchAll(/class="finger"[^>]*>(\d)</g)].map((match) => match[1])
    expect(nums).toEqual(['2', '1', '3'])
  })

  it('marks a muted low string on an open C', () => {
    const shapes = voicingsFor('guitar', parseNote('C')!.pc, 'maj', 8)
    const c = shapes.find((voicing) => pattern(voicing.frets) === 'x32010')
    expect(c).toBeTruthy()
    const svg = diagramSvg(c!, 'Guitar C')
    expect(svg).toContain('>x<')
    expect(svg).toContain('>o<')
  })
})
