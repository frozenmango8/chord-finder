import { strum } from './audio'
import { diagramSvg } from './diagram'
import { INSTRUMENTS, type InstrumentId } from './forms'
import {
  QUALITIES,
  QUALITY_LABEL,
  chordSymbol,
  noteName,
  spellChord,
  type Accidental,
  type Quality,
} from './theory'
import { fingeredRoot, transposeChart } from './transpose'
import { voicingsFor, type Voicing } from './voicing'

const ROOTS = [
  ['C', 0],
  ['C#', 1],
  ['D', 2],
  ['Eb', 3],
  ['E', 4],
  ['F', 5],
  ['F#', 6],
  ['G', 7],
  ['Ab', 8],
  ['A', 9],
  ['Bb', 10],
  ['B', 11],
] as const

const STORAGE_KEY = 'chord-finder'

interface State {
  instrument: InstrumentId
  root: string
  quality: Quality
  capo: number
  song: string
  semitones: number
  accidentals: Accidental
}

const DEFAULTS: State = {
  instrument: 'guitar',
  root: 'G',
  quality: 'maj',
  capo: 0,
  song: '',
  semitones: 0,
  accidentals: 'sharp',
}

function isInstrument(value: unknown): value is InstrumentId {
  return value === 'guitar' || value === 'ukulele'
}

function isQuality(value: unknown): value is Quality {
  return typeof value === 'string' && (QUALITIES as readonly string[]).includes(value)
}

function isRoot(value: unknown): value is string {
  return typeof value === 'string' && ROOTS.some((item) => item[0] === value)
}

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULTS }
    const saved = JSON.parse(raw) as Partial<State>
    const semitones = Number(saved.semitones)
    const capo = Number(saved.capo)
    return {
      instrument: isInstrument(saved.instrument) ? saved.instrument : DEFAULTS.instrument,
      root: isRoot(saved.root) ? saved.root : DEFAULTS.root,
      quality: isQuality(saved.quality) ? saved.quality : DEFAULTS.quality,
      capo: Number.isInteger(capo) ? Math.min(12, Math.max(0, capo)) : 0,
      song: typeof saved.song === 'string' ? saved.song : '',
      semitones: Number.isInteger(semitones) ? Math.min(12, Math.max(-12, semitones)) : 0,
      accidentals: saved.accidentals === 'flat' ? 'flat' : 'sharp',
    }
  } catch {
    return { ...DEFAULTS }
  }
}

const state = load()
let shown: Voicing[] = []

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode, or the quota is full. The page still works.
  }
}

function rootPc(name: string): number {
  return ROOTS.find((item) => item[0] === name)?.[1] ?? 7
}

function accidentalOf(name: string): Accidental {
  return name.includes('b') ? 'flat' : 'sharp'
}

function esc(text: string): string {
  return text.replace(/[&<>"]/g, (ch) => {
    if (ch === '&') return '&amp;'
    if (ch === '<') return '&lt;'
    if (ch === '>') return '&gt;'
    return '&quot;'
  })
}

const app = document.querySelector('#app')
if (!app) throw new Error('missing #app')

app.innerHTML = `
  <h1>Chord finder</h1>
  <p class="lede">Guitar and ukulele shapes, a capo cheat, and a box to shift a chart up or down.</p>

  <section aria-labelledby="lookup-heading">
    <h2 id="lookup-heading">Lookup</h2>
    <div class="controls">
      <fieldset>
        <legend>Instrument</legend>
        <label><input type="radio" name="instrument" value="guitar"> Guitar <span class="hint">EADGBE</span></label>
        <label><input type="radio" name="instrument" value="ukulele"> Ukulele <span class="hint">GCEA</span></label>
      </fieldset>
      <div>
        <div class="field-label" id="root-label">Root</div>
        <div class="choice-row" id="roots" role="group" aria-labelledby="root-label"></div>
      </div>
      <div>
        <div class="field-label" id="quality-label">Quality</div>
        <div class="choice-row" id="qualities" role="group" aria-labelledby="quality-label"></div>
      </div>
      <label class="capo-field">Capo fret
        <input id="capo" type="number" min="0" max="12" step="1" inputmode="numeric">
      </label>
    </div>
    <h3 id="chord-name" aria-live="polite"></h3>
    <p id="tones" class="tones"></p>
    <p id="capo-note" class="capo-note"></p>
    <div id="diagrams" class="diagrams"></div>
  </section>

  <section aria-labelledby="transpose-heading">
    <h2 id="transpose-heading">Transpose</h2>
    <p class="hint">Put chord names on their own line, or wrap them in [brackets] in a lyric. | bars are left alone.</p>
    <label class="stack" for="song">Song</label>
    <textarea id="song" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <div class="shift">
      <button type="button" id="down" aria-label="Down a semitone">Down</button>
      <span id="shift">0</span>
      <button type="button" id="up" aria-label="Up a semitone">Up</button>
      <button type="button" id="zero">Reset</button>
      <label>Accidentals
        <select id="accidentals">
          <option value="sharp">Sharps</option>
          <option value="flat">Flats</option>
        </select>
      </label>
    </div>
    <h3 id="result-label">Chart</h3>
    <p id="result-empty" class="hint">The shifted chart shows up here.</p>
    <pre id="result" class="chart" tabindex="0" aria-labelledby="result-label"></pre>
  </section>
`

function required(id: string): HTMLElement {
  const node = document.getElementById(id)
  if (!node) throw new Error(`#${id} missing`)
  return node
}

function requiredAs<T extends HTMLElement>(id: string, kind: new () => T): T {
  const node = document.getElementById(id)
  if (!(node instanceof kind)) throw new Error(`#${id} missing`)
  return node
}

const rootsEl = required('roots')
const qualitiesEl = required('qualities')
const diagrams = required('diagrams')
const chordName = required('chord-name')
const tones = required('tones')
const capoNote = required('capo-note')
const shift = required('shift')
const result = required('result')
const resultEmpty = required('result-empty')
const song = requiredAs('song', HTMLTextAreaElement)
const capoInput = requiredAs('capo', HTMLInputElement)
const accidentals = requiredAs('accidentals', HTMLSelectElement)
const down = requiredAs('down', HTMLButtonElement)
const up = requiredAs('up', HTMLButtonElement)
const zero = requiredAs('zero', HTMLButtonElement)

for (const [name] of ROOTS) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = name
  button.dataset.root = name
  button.addEventListener('click', () => {
    state.root = name
    save()
    renderChord()
  })
  rootsEl.append(button)
}

for (const quality of QUALITIES) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = QUALITY_LABEL[quality]
  button.dataset.quality = quality
  button.addEventListener('click', () => {
    state.quality = quality
    save()
    renderChord()
  })
  qualitiesEl.append(button)
}

function renderChord() {
  const sounding = chordSymbol(state.root, state.quality)
  const playPc = fingeredRoot(rootPc(state.root), state.capo)
  const playName = state.capo === 0 ? state.root : noteName(playPc, accidentalOf(state.root))
  const fingered = chordSymbol(playName, state.quality)
  shown = voicingsFor(state.instrument, playPc, state.quality)

  chordName.textContent = sounding
  tones.textContent = spellChord(state.root, state.quality).join(' · ')
  document.title = `${sounding} · Chord finder`
  capoNote.textContent =
    state.capo === 0
      ? 'No capo. The diagrams are the chord you hear.'
      : `Capo ${state.capo}: finger ${fingered}. It sounds as ${sounding}. Frets are counted from the capo.`

  for (const button of rootsEl.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.root === state.root))
  }
  for (const button of qualitiesEl.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.quality === state.quality))
  }
  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="instrument"]')) {
    input.checked = input.value === state.instrument
  }

  if (shown.length === 0) {
    diagrams.innerHTML = '<p class="hint">No fingering for that one.</p>'
    return
  }

  const instrument = INSTRUMENTS[state.instrument].name
  diagrams.innerHTML = shown
    .map((voicing, index) => {
      const marks = voicing.frets.map((fret) => (fret < 0 ? 'x' : String(fret))).join(' ')
      const title = `${instrument} ${fingered}, ${voicing.label}: ${marks}`
      return `<figure class="grip">
        ${diagramSvg(voicing, title)}
        <figcaption>
          <span>${esc(voicing.label)}</span>
          <button type="button" data-play="${index}" aria-label="Play ${esc(voicing.label)}">Play</button>
        </figcaption>
      </figure>`
    })
    .join('')
}

function renderSong() {
  const n = state.semitones
  shift.textContent = n > 0 ? `+${n}` : String(n)
  down.disabled = n <= -12
  up.disabled = n >= 12
  const empty = state.song.trim() === ''
  resultEmpty.hidden = !empty
  result.hidden = empty
  result.textContent = empty ? '' : transposeChart(state.song, n, state.accidentals)
}

document.querySelectorAll<HTMLInputElement>('input[name="instrument"]').forEach((input) => {
  input.addEventListener('change', () => {
    if (!isInstrument(input.value)) return
    state.instrument = input.value
    save()
    renderChord()
  })
})

capoInput.value = String(state.capo)
capoInput.addEventListener('input', () => {
  const n = Number(capoInput.value)
  if (!Number.isInteger(n) || n < 0 || n > 12) return
  state.capo = n
  save()
  renderChord()
})
capoInput.addEventListener('change', () => {
  const n = Number(capoInput.value)
  state.capo = Number.isInteger(n) ? Math.min(12, Math.max(0, n)) : 0
  capoInput.value = String(state.capo)
  save()
  renderChord()
})

diagrams.addEventListener('click', (event) => {
  const target = event.target
  if (!(target instanceof Element)) return
  const button = target.closest('button[data-play]')
  if (!(button instanceof HTMLButtonElement)) return
  const voicing = shown[Number(button.dataset.play)]
  if (voicing) strum(voicing.midi, state.capo)
})

song.placeholder = [
  'G            D            Em           C',
  'Chords on a line of their own',
  '[Am] Or [C] wrapped [G] in brackets',
].join('\n')
song.value = state.song
song.addEventListener('input', () => {
  state.song = song.value
  save()
  renderSong()
})

down.addEventListener('click', () => {
  state.semitones = Math.max(-12, state.semitones - 1)
  save()
  renderSong()
})
up.addEventListener('click', () => {
  state.semitones = Math.min(12, state.semitones + 1)
  save()
  renderSong()
})
zero.addEventListener('click', () => {
  state.semitones = 0
  save()
  renderSong()
})

accidentals.value = state.accidentals
accidentals.addEventListener('change', () => {
  state.accidentals = accidentals.value === 'flat' ? 'flat' : 'sharp'
  save()
  renderSong()
})

renderChord()
renderSong()
