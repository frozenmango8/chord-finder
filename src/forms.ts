import type { Quality } from './theory'

export type InstrumentId = 'guitar' | 'ukulele'

export interface Instrument {
  id: InstrumentId
  name: string
  tuning: string
  open: number[]
  midi: number[]
}

export const INSTRUMENTS: Record<InstrumentId, Instrument> = {
  guitar: {
    id: 'guitar',
    name: 'Guitar',
    tuning: 'EADGBE',
    open: [4, 9, 2, 7, 11, 4],
    midi: [40, 45, 50, 55, 59, 64],
  },
  ukulele: {
    id: 'ukulele',
    name: 'Ukulele',
    tuning: 'GCEA',
    open: [7, 0, 4, 9],
    midi: [67, 60, 64, 69],
  },
}

export interface Form {
  instrument: InstrumentId
  quality: Quality
  label: string
  frets: number[]
  rootString: number
  slide: boolean
  // Index finger across these strings at the nut of the template.
  barre?: { from: number; to: number }
}

function shape(
  instrument: InstrumentId,
  quality: Quality,
  label: string,
  pattern: string,
  rootString: number,
  slide = false,
  barre?: [number, number],
): Form {
  const frets = [...pattern].map((ch) => {
    if (ch === 'x') return -1
    const fret = Number(ch)
    if (!Number.isInteger(fret)) throw new Error(`bad pattern ${pattern}`)
    return fret
  })
  const width = INSTRUMENTS[instrument].open.length
  if (frets.length !== width) throw new Error(`${pattern} is not a ${instrument} shape`)
  if (frets[rootString] == null || frets[rootString] < 0) {
    throw new Error(`${pattern} has no root on string ${rootString}`)
  }
  return {
    instrument,
    quality,
    label,
    frets,
    rootString,
    slide,
    barre: barre ? { from: barre[0], to: barre[1] } : undefined,
  }
}

function g(
  quality: Quality,
  label: string,
  pattern: string,
  rootString: number,
  slide = false,
  barre?: [number, number],
): Form {
  return shape('guitar', quality, label, pattern, rootString, slide, barre)
}

function u(
  quality: Quality,
  label: string,
  pattern: string,
  rootString: number,
  slide = false,
  barre?: [number, number],
): Form {
  return shape('ukulele', quality, label, pattern, rootString, slide, barre)
}

// Patterns are low string to high string. x is muted. Sliding shapes move up the neck;
// the rest are open chords that only make sense at the nut.
export const FORMS: Form[] = [
  g('maj', 'E shape', '022100', 0, true, [0, 5]),
  g('maj', 'A shape', 'x02220', 1, true, [1, 5]),
  g('maj', 'D shape', 'xx0232', 2, true),
  g('maj', 'compact', 'xx3211', 2, true),
  g('maj', 'open', 'x32010', 1),
  g('maj', 'open', '320003', 0),

  g('min', 'E shape', '022000', 0, true, [0, 5]),
  g('min', 'A shape', 'x02210', 1, true, [1, 5]),
  g('min', 'D shape', 'xx0231', 2, true),
  g('min', 'compact', 'xx3111', 2, true),

  g('7', 'E shape', '020100', 0, true, [0, 5]),
  g('7', 'A shape', 'x02020', 1, true, [1, 5]),
  g('7', 'D shape', 'xx0212', 2, true),
  g('7', 'open', '320001', 0),
  g('7', 'open', 'x32310', 1),
  g('7', 'open', 'x21202', 1),

  g('maj7', 'E shape', '021100', 0, true, [0, 5]),
  g('maj7', 'A shape', 'x02120', 1, true, [1, 5]),
  g('maj7', 'D shape', 'xx0222', 2, true),
  g('maj7', 'open', 'x32000', 1),
  g('maj7', 'open', '320002', 0),

  g('m7', 'E shape', '020000', 0, true, [0, 5]),
  g('m7', 'A shape', 'x02010', 1, true, [1, 5]),
  g('m7', 'D shape', 'xx0211', 2, true),

  g('sus2', 'E shape', '024400', 0, true, [0, 5]),
  g('sus2', 'A shape', 'x02200', 1, true, [1, 5]),
  g('sus2', 'D shape', 'xx0230', 2, true),
  g('sus2', 'open', 'x30033', 1),

  g('sus4', 'E shape', '022200', 0, true, [0, 5]),
  g('sus4', 'A shape', 'x02230', 1, true, [1, 5]),
  g('sus4', 'D shape', 'xx0233', 2, true),
  g('sus4', 'open', '330013', 0),

  g('dim', 'E shape', '0120xx', 0, true, [0, 3]),
  g('dim', 'A shape', 'x0121x', 1, true),
  g('dim', 'D shape', 'xx0131', 2, true),

  g('aug', 'E shape', '032110', 0, true, [0, 5]),
  g('aug', 'A shape', 'x03221', 1, true),

  g('add9', 'E shape', '022102', 0, true, [0, 4]),
  g('add9', 'A shape', 'x02420', 1, true, [1, 5]),
  g('add9', 'open', 'x32030', 1),
  g('add9', 'open', '320203', 0),

  u('maj', 'C shape', '0003', 1, true, [0, 2]),
  u('maj', 'A shape', '2100', 3, true),
  u('maj', 'G shape', '0232', 0, true),
  u('maj', 'F shape', '2010', 2, true, [0, 3]),
  u('maj', 'D shape', '2220', 1, true),

  u('min', 'A shape', '2000', 3, true, [1, 3]),
  u('min', 'barre', 'x000', 3, true, [1, 3]),
  u('min', 'D shape', '2210', 1, true),
  u('min', 'E shape', '0432', 1),

  u('7', 'A shape', '0100', 3, true, [0, 3]),
  u('7', 'C shape', '0001', 1, true, [0, 2]),
  u('7', 'G shape', '0212', 0, true),
  u('7', 'E shape', '1202', 2, true),
  u('7', 'D shape', '2223', 1, true),

  u('maj7', 'A shape', '1100', 3, true),
  u('maj7', 'C shape', '0002', 1, true, [0, 2]),
  u('maj7', 'G shape', '0222', 0, true),

  u('m7', 'A shape', '0000', 3, true, [0, 3]),
  u('m7', 'E shape', '0202', 2, true, [0, 3]),
  u('m7', 'D shape', '2213', 1, true),

  u('sus2', 'F shape', '001x', 2, true),
  u('sus2', 'D shape', '2200', 1, true),
  u('sus2', 'G shape', '0230', 0, true),
  u('sus2', 'C shape', '0233', 3, true),

  u('sus4', 'C shape', '0013', 1, true, [0, 2]),
  u('sus4', 'A shape', '2200', 3, true),
  u('sus4', 'G shape', '0233', 0, true),
  u('sus4', 'D shape', '2230', 1, true),

  u('dim', 'E shape', '0x01', 2, true),
  u('dim', 'G shape', '01x1', 0, true),
  u('dim', 'D shape', '121x', 1, true),
  u('dim', 'open', '0131', 0),

  u('aug', 'C shape', '1003', 1, true),
  u('aug', 'A shape', '2110', 3, true),
  u('aug', 'G shape', '0332', 0, true),

  u('add9', 'F shape', '0010', 2, true, [0, 3]),
  u('add9', 'C shape', '0203', 3, true, [0, 2]),
  u('add9', 'G shape', '2232', 2, true),
]
