import { describe, expect, it } from 'vitest'
import { fingeredRoot, isChordLine, parseChord, transposeChart } from './transpose'

describe('parseChord', () => {
  it('splits root, suffix, and bass', () => {
    expect(parseChord('F#m7')).toEqual({ root: 'F#', suffix: 'm7' })
    expect(parseChord('Bbmaj7')).toEqual({ root: 'Bb', suffix: 'maj7' })
    expect(parseChord('G/B')).toEqual({ root: 'G', suffix: '', bass: 'B' })
    expect(parseChord('Dsus4')).toEqual({ root: 'D', suffix: 'sus4' })
    expect(parseChord('Hello')).toBeNull()
    expect(parseChord('Am7stuff')).toBeNull()
  })
})

describe('isChordLine', () => {
  it('ignores lyric lines and bar lines', () => {
    expect(isChordLine('G        D        Em       C')).toBe(true)
    expect(isChordLine('| Bb | Eb |')).toBe(true)
    expect(isChordLine('Hello from the other line')).toBe(false)
    expect(isChordLine('[Chorus]')).toBe(false)
    expect(isChordLine('')).toBe(false)
  })
})

describe('transposeChart', () => {
  it('shifts a chord line and leaves the lyric alone', () => {
    const song = ['G        D        Em       C', 'Hello from the other line'].join('\n')
    expect(transposeChart(song, 2, 'sharp')).toBe(
      ['A        E        F#m      D', 'Hello from the other line'].join('\n'),
    )
  })

  it('uses the accidental preference', () => {
    expect(transposeChart('G D Em C', 1, 'flat')).toBe('Ab Eb Fm Db')
    expect(transposeChart('G D', 1, 'sharp')).toBe('G# D#')
    expect(transposeChart('Bb F', -2, 'flat')).toBe('Ab Eb')
    expect(transposeChart('F#m7', 1, 'flat')).toBe('Gm7')
  })

  it('transposes bracketed chords and slash bass notes', () => {
    expect(transposeChart('[Am] word [C]', -2, 'flat')).toBe('[Gm] word [Bb]')
    expect(transposeChart('[Chorus]', 2, 'sharp')).toBe('[Chorus]')
    expect(transposeChart('G/B', 2, 'sharp')).toBe('A/C#')
    expect(transposeChart('Cmaj7', 2, 'sharp')).toBe('Dmaj7')
  })

  it('borrows spaces so columns stay put when names get longer', () => {
    expect(transposeChart('G   D', 1, 'sharp')).toBe('G#  D#')
    expect(transposeChart('G   D', 1, 'flat')).toBe('Ab  Eb')
  })

  it('renames flats to sharps even when the interval is zero', () => {
    expect(transposeChart('Bb', 0, 'sharp')).toBe('A#')
  })
})

describe('fingeredRoot', () => {
  it('drops the sounding root by the capo', () => {
    expect(fingeredRoot(7, 3)).toBe(4)
    expect(fingeredRoot(7, 0)).toBe(7)
    expect(fingeredRoot(4, 1)).toBe(3)
    expect(fingeredRoot(0, 12)).toBe(0)
  })
})
