import { describe, expect, it } from 'vitest'
import { FORMS, INSTRUMENTS, type InstrumentId } from './forms'
import { chordTones, noteName, parseNote, QUALITIES, requiredIntervals, type Quality } from './theory'
import { voicingsFor, type Voicing } from './voicing'

function pattern(frets: number[]): string {
  return frets.map((fret) => (fret < 0 ? 'x' : String(fret))).join('')
}

function pitchClasses(voicing: Voicing): number[] {
  const tuning = INSTRUMENTS[voicing.instrument]
  const pcs: number[] = []
  voicing.frets.forEach((fret, index) => {
    if (fret >= 0) pcs.push((tuning.open[index] + fret) % 12)
  })
  return pcs
}

describe('catalog', () => {
  it('keeps every written shape playable for its own root', () => {
    for (const form of FORMS) {
      const tuning = INSTRUMENTS[form.instrument]
      const root = (tuning.open[form.rootString] + form.frets[form.rootString]) % 12
      const found = voicingsFor(form.instrument, root, form.quality, 12)
      const written = form.frets.join(',')
      expect(found.some((voicing) => voicing.frets.join(',') === written), `${form.label} ${written}`).toBe(
        true,
      )
    }
  })
})

describe('voicingsFor', () => {
  it('has at least one honest grip for every chord', () => {
    for (const instrument of ['guitar', 'ukulele'] as InstrumentId[]) {
      for (const quality of QUALITIES) {
        for (let pc = 0; pc < 12; pc++) {
          const found = voicingsFor(instrument, pc, quality)
          expect(found.length, `${instrument} ${noteName(pc, 'sharp')} ${quality}`).toBeGreaterThan(0)
          for (const voicing of found) {
            expect(voicing.frets).toHaveLength(INSTRUMENTS[instrument].open.length)
            const pcs = pitchClasses(voicing)
            const allowed = chordTones(pc, quality)
            for (const sounded of pcs) expect(allowed).toContain(sounded)
            for (const step of requiredIntervals(quality)) {
              expect(pcs).toContain((pc + step) % 12)
            }
            expect(voicing.midi).toHaveLength(pcs.length)
            const unique = new Set(found.map((item) => item.frets.join(',')))
            expect(unique.size).toBe(found.length)
          }
        }
      }
    }
  })

  it('knows the open chords people actually play', () => {
    const guitar = (name: string, quality: Quality) =>
      voicingsFor('guitar', parseNote(name)!.pc, quality, 8).map((voicing) => pattern(voicing.frets))
    const uke = (name: string, quality: Quality) =>
      voicingsFor('ukulele', parseNote(name)!.pc, quality, 8).map((voicing) => pattern(voicing.frets))

    expect(guitar('E', 'maj')[0]).toBe('022100')
    expect(guitar('A', 'min')[0]).toBe('x02210')
    expect(guitar('C', 'maj')).toContain('x32010')
    expect(guitar('G', 'maj')[0]).toBe('320003')
    expect(guitar('D', '7')).toContain('xx0212')
    expect(guitar('F', 'maj')).toContain('133211')

    expect(uke('C', 'maj')[0]).toBe('0003')
    expect(uke('A', 'min')[0]).toBe('2000')
    expect(uke('G', 'maj')[0]).toBe('0232')
    expect(uke('F', 'maj')[0]).toBe('2010')
    expect(uke('A', 'm7')[0]).toBe('0000')
  })

  it('marks the F barre and keeps open E unbarred', () => {
    const f = voicingsFor('guitar', parseNote('F')!.pc, 'maj', 6).find((voicing) => pattern(voicing.frets) === '133211')
    expect(f?.barre).toEqual({ fret: 1, from: 0, to: 5 })
    expect(f?.label).toBe('E shape, fret 1')

    const e = voicingsFor('guitar', parseNote('E')!.pc, 'maj')[0]
    expect(e.barre).toBeUndefined()
    expect(e.midi).toEqual([40, 47, 52, 56, 59, 64])
  })
})
