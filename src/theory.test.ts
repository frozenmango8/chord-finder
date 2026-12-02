import { describe, expect, it } from 'vitest'
import {
  chordSymbol,
  chordTones,
  noteName,
  parseNote,
  requiredIntervals,
  spellChord,
  transposePc,
} from './theory'

describe('parseNote', () => {
  it('reads naturals, sharps, and flats', () => {
    expect(parseNote('C')).toEqual({ pc: 0, letter: 0 })
    expect(parseNote('F#')?.pc).toBe(6)
    expect(parseNote('Bb')?.pc).toBe(10)
    expect(parseNote('Eb')?.pc).toBe(3)
    expect(parseNote('E#')?.pc).toBe(5)
    expect(parseNote('H')).toBeNull()
    expect(parseNote('Cmajor')).toBeNull()
  })
})

describe('transposePc', () => {
  it('wraps around the octave', () => {
    expect(transposePc(11, 1)).toBe(0)
    expect(transposePc(0, -1)).toBe(11)
    expect(transposePc(7, 12)).toBe(7)
    expect(transposePc(4, -3)).toBe(1)
  })
})

describe('noteName', () => {
  it('uses the requested accidental', () => {
    expect(noteName(1, 'sharp')).toBe('C#')
    expect(noteName(1, 'flat')).toBe('Db')
    expect(noteName(6, 'sharp')).toBe('F#')
    expect(noteName(6, 'flat')).toBe('Gb')
    expect(noteName(0, 'flat')).toBe('C')
  })
})

describe('chordTones', () => {
  it('builds the pitch classes of common chords', () => {
    expect(chordTones(0, 'maj')).toEqual([0, 4, 7])
    expect(chordTones(9, 'min')).toEqual([9, 0, 4])
    expect(chordTones(7, '7')).toEqual([7, 11, 2, 5])
    expect(chordTones(2, 'maj7')).toEqual([2, 6, 9, 1])
    expect(chordTones(4, 'm7')).toEqual([4, 7, 11, 2])
    expect(chordTones(5, 'sus4')).toEqual([5, 10, 0])
    expect(chordTones(11, 'dim')).toEqual([11, 2, 5])
    expect(chordTones(0, 'aug')).toEqual([0, 4, 8])
    expect(chordTones(4, 'add9')).toEqual([4, 6, 8, 11])
    expect(chordTones(0, 'sus2')).toEqual([0, 2, 7])
  })
})

describe('requiredIntervals', () => {
  it('lets a 7th chord omit the fifth', () => {
    expect(requiredIntervals('7')).toEqual([0, 4, 10])
    expect(requiredIntervals('maj7')).toEqual([0, 4, 11])
    expect(requiredIntervals('m7')).toEqual([0, 3, 10])
    expect(requiredIntervals('add9')).toEqual([0, 2, 4])
    expect(requiredIntervals('dim')).toEqual([0, 3, 6])
  })
})

describe('spellChord', () => {
  it('picks letters a third apart instead of raw sharps', () => {
    expect(spellChord('C', 'maj')).toEqual(['C', 'E', 'G'])
    expect(spellChord('C', 'dim')).toEqual(['C', 'Eb', 'Gb'])
    expect(spellChord('F#', 'maj')).toEqual(['F#', 'A#', 'C#'])
    expect(spellChord('Bb', 'min')).toEqual(['Bb', 'Db', 'F'])
    expect(spellChord('Eb', 'maj')).toEqual(['Eb', 'G', 'Bb'])
    expect(spellChord('E', 'aug')).toEqual(['E', 'G#', 'B#'])
    expect(spellChord('C', 'sus4')).toEqual(['C', 'F', 'G'])
    expect(spellChord('C', 'sus2')).toEqual(['C', 'D', 'G'])
    expect(spellChord('D', 'add9')).toEqual(['D', 'E', 'F#', 'A'])
    expect(spellChord('G', '7')).toEqual(['G', 'B', 'D', 'F'])
    expect(spellChord('A', 'm7')).toEqual(['A', 'C', 'E', 'G'])
    expect(spellChord('F', 'maj7')).toEqual(['F', 'A', 'C', 'E'])
  })

  it('rejects junk', () => {
    expect(() => spellChord('H', 'maj')).toThrow()
  })
})

describe('chordSymbol', () => {
  it('drops the suffix on major chords', () => {
    expect(chordSymbol('G', 'maj')).toBe('G')
    expect(chordSymbol('Bb', 'min')).toBe('Bbm')
    expect(chordSymbol('F#', 'maj7')).toBe('F#maj7')
  })
})
