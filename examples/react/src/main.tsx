import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { showTell } from 'show-tell'
import { themeNames, loadTheme } from '../../shared/themes'
import { createDrums, voices } from './audio'
import './style.css'

function pattern(...rows: string[]) {
  return rows.map((row) => [...row].map((pad) => pad === 'x'))
}

const presets = {
  Sundown: pattern('x...x...x...x...', '....x.......x...', '..x...x...x...xx', '...x.....x.x....'),
  Breakbeat: pattern('x..x..x...x...x.', '....x..x....x..x', 'x.x.xx..x.x.x.xx', '..x.....x..x....'),
  Halftime: pattern('x....x....x...x.', '........x.......', 'x...x.x...x...xx', '..x.........x...')
}
type Preset = keyof typeof presets

function attachHelp(root: HTMLElement) {
  return showTell({
    root,
    storageKey: 'looproom-news',
    tutorials: [
      {
        id: 'switch-pattern',
        question: 'How do I load a new beat?',
        steps: [
          {
            target: 'patterns',
            text: 'Open the pattern bank.',
            advance: 'click',
            skip: () => !!root.querySelector('[data-show-tell="breakbeat"]')
          },
          {
            target: 'breakbeat',
            text: 'Choose Breakbeat. Your edits to the other patterns stay in this session.',
            advance: 'click'
          },
          {
            target: 'transport',
            text: 'Play or stop the new beat here. Switch patterns during playback to keep the same tempo.',
            advance: 'next'
          }
        ]
      }
    ],
    releases: [
      {
        id: 'pattern-bank',
        date: '2026-10-18',
        title: 'Three beats, one tempo',
        body: 'Switch between Sundown, Breakbeat and Halftime without losing edits or interrupting the loop.',
        tutorial: 'switch-pattern'
      }
    ]
  })
}

function Machine() {
  const machine = useRef<HTMLElement>(null)
  const help = useRef<ReturnType<typeof attachHelp> | null>(null)
  const drums = useRef<ReturnType<typeof createDrums> | null>(null)
  const [preset, setPreset] = useState<Preset>('Sundown')
  const [patterns, setPatterns] = useState(presets)
  const [open, setOpen] = useState(false)
  const [bank, setBank] = useState(0)
  const [bpm, setBpm] = useState(108)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [step, setStep] = useState(-1)
  const [error, setError] = useState('')
  const beat = patterns[preset]
  const live = useRef({ beat, bpm })

  useEffect(() => {
    live.current = { beat, bpm }
  }, [beat, bpm])

  useEffect(() => {
    const instance = attachHelp(machine.current!)
    help.current = instance
    return () => {
      instance.destroy()
      help.current = null
      drums.current?.close()
      drums.current = null
    }
  }, [])

  function sound() {
    try {
      const audio = (drums.current ??= createDrums())
      void audio
        .output(muted)
        .catch(() => setError('Could not start audio. Check your browser’s sound settings.'))
      return audio
    } catch {
      setError('Web Audio is unavailable in this browser.')
    }
  }

  function transport() {
    if (playing) {
      drums.current?.stop()
      setStep(-1)
    } else {
      const audio = sound()
      if (!audio) return
      audio.play(() => live.current, setStep)
    }
    setPlaying(!playing)
  }

  function toggle(row: number, column: number) {
    const voice = voices[row]
    if (!playing && !muted && voice && !beat[row]?.[column]) sound()?.hit(voice)
    const next = beat.map((line, i) => (i !== row ? line : line.map((on, j) => (j === column ? !on : on))))
    setPatterns({ ...patterns, [preset]: next })
  }

  async function changeTheme(picker: HTMLSelectElement) {
    const name = picker.value
    const theme = await loadTheme(name)
    if (picker.value === name) help.current?.setTheme(theme)
  }

  return (
    <>
      <header>
        <h1>
          <svg viewBox="0 0 44 32" aria-hidden="true">
            <path d="M4 17v5M13 6v21M22 3v20M31 10v19M40 11v6" />
          </svg>
          Looproom
        </h1>
        <label>
          Theme
          <select aria-label="Theme" onChange={(event) => void changeTheme(event.currentTarget)}>
            {themeNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </header>

      <main ref={machine}>
        <div className="plate">
          <strong>LR–04</strong>
          <span>Rhythm machine</span>
          <i className="stripe" />
        </div>

        <section className="console" aria-label="Playback controls">
          <button
            className="transport"
            data-show-tell="transport"
            aria-pressed={playing}
            data-explain={
              playing ? 'Stop the loop and return to the first step.' : 'Start the loop at the first step.'
            }
            data-question={playing ? 'How do I stop the loop?' : 'How do I play my beat?'}
            onClick={transport}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={playing ? 'M4 4h16v16H4Z' : 'M5 2 22 12 5 22Z'} />
            </svg>
            {playing ? 'Stop' : 'Play'}
          </button>

          <div className="display">
            <button
              className="preset"
              data-show-tell="patterns"
              aria-expanded={open}
              aria-controls="patterns"
              data-explain="Browse three editable patterns. Choose one to load it at the current tempo."
              onClick={() => setOpen(!open)}
            >
              <small>Pattern</small>
              <b>
                {preset}
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m3 6 5 5 5-5" />
                </svg>
              </b>
            </button>
            <div className="scope" aria-hidden="true">
              {beat[0]?.map((_, i) => {
                const strength = beat.reduce((sum, line, index) => sum + (line[i] ? 4 - index : 0), 0)
                return <i key={i} className={i === step ? 'now' : ''} style={{ height: 4 + strength * 5 }} />
              })}
            </div>
            <div className="tempo">
              <button aria-label="Slow down" disabled={bpm <= 60} onClick={() => setBpm(bpm - 2)}>
                −
              </button>
              <output aria-label="Tempo">
                {bpm}
                <small>BPM</small>
              </output>
              <button
                data-show-tell="faster"
                data-explain="Increase the tempo by two beats per minute."
                data-question="How do I speed up the loop?"
                aria-label="Speed up"
                disabled={bpm >= 180}
                onClick={() => setBpm(bpm + 2)}
              >
                +
              </button>
            </div>
          </div>

          <button
            className="mute"
            data-show-tell="mute"
            data-explain="Silence the speakers without stopping the sequencer."
            aria-label="Mute"
            aria-pressed={muted}
            onClick={() => {
              void drums.current?.output(!muted)
              setMuted(!muted)
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 9h4l5-4v14l-5-4H3Z" />
              <path d={muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14'} />
            </svg>
          </button>
        </section>

        {open && (
          <section id="patterns" aria-label="Pattern bank">
            {(Object.keys(presets) as Preset[]).map((name) => (
              <button
                key={name}
                data-show-tell={name.toLowerCase()}
                aria-pressed={name === preset}
                data-explain={`Load ${name} at ${bpm} BPM.`}
                onClick={() => {
                  setPreset(name)
                  setOpen(false)
                }}
              >
                {name}
              </button>
            ))}
          </section>
        )}

        <section className="matrix" data-bank={bank} aria-label="Step sequencer">
          <div className="steps line" aria-hidden="true">
            <span>Step</span>
            {beat[0]?.map((_, i) => (
              <i className={step === i ? 'now' : ''} key={i}>
                {i + 1}
              </i>
            ))}
          </div>
          {voices.map((voice, row) => (
            <div key={voice} className="line voice" role="group" aria-label={voice}>
              <strong>
                <i />
                {voice}
              </strong>
              {beat[row]?.map((on, i) => (
                <button
                  key={i}
                  aria-label={`${voice} step ${i + 1}`}
                  aria-pressed={on}
                  {...(row === 0 &&
                    i === bank * 8 && {
                      'data-show-tell': 'kick-pad',
                      'data-question': 'How do I edit a drum hit?',
                      'data-explain':
                        'Press a pad to add or remove a hit. Lit pads play when the loop reaches their step.'
                    })}
                  className={step === i ? 'now' : ''}
                  onClick={() => toggle(row, i)}
                />
              ))}
            </div>
          ))}
        </section>

        <div className="bottom">
          <span className="vents" aria-hidden="true" />
          <div className="banks">
            {['1–8', '9–16'].map((name, index) => (
              <button
                key={name}
                aria-label={`Steps ${name}`}
                aria-pressed={bank === index}
                onClick={() => setBank(index)}
              >
                {name}
              </button>
            ))}
          </div>
          <button
            data-show-tell="restore"
            data-explain={`Restore the original ${preset} pattern. This replaces your edits to this beat.`}
            data-question="How do I reset this beat?"
            onClick={() => setPatterns({ ...patterns, [preset]: presets[preset] })}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 4v5h5M3 9a7 7 0 1 1 1 5" />
            </svg>
            Reset beat
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Machine />
  </StrictMode>
)
