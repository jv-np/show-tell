import { createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import { render } from 'solid-js/web'
import { showTell } from 'show-tell'
import { loadTheme, themeNames } from '../../shared/themes'
import { Portrait } from './Portrait'
import './garden.css'

const plants = [
  {
    name: 'Monstera',
    species: 'Monstera deliciosa',
    room: 'Living room',
    light: 'Bright, indirect',
    advice: 'A bright spot out of the direct afternoon sun.',
    days: 7,
    ago: 7
  },
  {
    name: 'Calathea',
    species: 'Goeppertia ornata',
    room: 'Bedroom',
    light: 'Soft, filtered',
    advice: 'Set it near a window with a sheer curtain.',
    days: 5,
    ago: 3
  },
  {
    name: 'Cactus',
    species: 'Opuntia microdasys',
    room: 'Sunroom',
    light: 'Full sun',
    advice: 'Choose a windowsill with several hours of direct sunlight.',
    days: 21,
    ago: 6
  }
] as const

const day = 86_400_000
const now = new Date()
const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / day
const date = (n: number) =>
  new Date(n * day).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const storageKey = 'stillroom.care'
type Care = { interval: number; last: number; previous?: number }

function readGarden() {
  const state: Care[] = plants.map((plant) => ({ interval: plant.days, last: today - plant.ago }))
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (
      Array.isArray(saved) &&
      saved.length === plants.length &&
      saved.every(
        (p) =>
          p &&
          Number.isInteger(p.interval) &&
          p.interval > 0 &&
          p.interval <= 30 &&
          Number.isInteger(p.last) &&
          (p.previous === undefined || Number.isInteger(p.previous))
      )
    ) {
      return saved as typeof state
    }
  } catch {}
  return state
}

const paths = {
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  drop: 'M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0c0-4-5-9-7-13ZM9 15a3 3 0 0 0 3 3',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 2 2 5-4',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  edit: 'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
  undo: 'M8 4 3 9l5 5M3 9h12a6 6 0 0 1 0 12h-4'
}

function Icon(props: { name: keyof typeof paths }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      aria-hidden="true"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      fill="none"
    >
      <path d={paths[props.name]} />
    </svg>
  )
}

function Garden() {
  const [index, setIndex] = createSignal(0)
  const [care, setCare] = createSignal(readGarden())
  const [editing, setEditing] = createSignal(false)
  const [interval, setIntervalDays] = createSignal(7)
  const plant = () => plants[index()]
  const current = () => care()[index()]
  const due = () => current().last + current().interval
  const watered = () => current().last === today && current().previous !== undefined
  let root!: HTMLElement
  let theme!: HTMLSelectElement
  let help: ReturnType<typeof showTell>

  function choose(offset: number) {
    setEditing(false)
    setIndex((i) => (i + offset + plants.length) % plants.length)
  }

  function save(change: Partial<Care>) {
    setCare((state) => state.map((value, i) => (i === index() ? { ...value, ...change } : value)))
    try {
      localStorage.setItem(storageKey, JSON.stringify(care()))
    } catch {}
    setEditing(false)
  }

  function toggleWatering() {
    const { last, previous } = current()
    save(
      last === today && previous !== undefined
        ? { last: previous, previous: undefined }
        : { last: today, previous: last }
    )
  }

  onMount(() => {
    help = showTell({
      root,
      storageKey: 'stillroom.releases',
      tutorials: [
        {
          id: 'schedule-tour',
          question: 'How do I change the watering interval?',
          steps: [
            {
              target: 'schedule',
              text: 'Open the schedule for this plant.',
              advance: 'click',
              skip: editing
            },
            {
              target: 'interval',
              text: 'Choose how many days to wait between watering and the next soil check.',
              advance: 'next'
            },
            { target: 'save', text: 'Save the interval for this plant only.', advance: 'click' }
          ]
        }
      ],
      releases: [
        {
          id: 'custom-schedules',
          title: 'Individual watering schedules',
          body: 'Set a different interval for each plant. Your next soil check updates as soon as you save.',
          tutorial: 'schedule-tour'
        }
      ]
    })
    onCleanup(() => help.destroy())
  })

  async function switchTheme() {
    const name = theme.value
    const selected = await loadTheme(name)
    if (theme.isConnected && theme.value === name) help.setTheme(selected)
  }

  return (
    <>
      <header class="masthead">
        <div class="brand">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
            <path d="M17 33C3 33 0 24 0 16c9 0 17 5 17 17ZM19 33c12 0 17-9 17-17-9 0-17 5-17 17ZM18 22Q7 9 18 0q11 9 0 22Z" />
          </svg>
          Stillroom
        </div>
        <label class="theme">
          Help theme
          <select ref={theme} aria-label="Theme" onChange={switchTheme}>
            <For each={themeNames}>{(name) => <option>{name}</option>}</For>
          </select>
        </label>
      </header>
      <main ref={root}>
        <div class="gallery">
          <Show when={plant()} keyed>
            {(p) => <Portrait name={p.name} />}
          </Show>
          <nav aria-label="My plants">
            <button type="button" aria-label="Previous plant" onClick={() => choose(-1)}>
              <Icon name="back" />
            </button>
            <span aria-live="polite">
              {index() + 1} &nbsp; / &nbsp; {plants.length}
            </span>
            <button
              type="button"
              aria-label="Next plant"
              data-show-tell="next-plant"
              data-question="How do I see my other plants?"
              data-explain="Switch to the next plant in your collection."
              onClick={() => choose(1)}
            >
              <Icon name="next" />
            </button>
          </nav>
        </div>

        <section aria-labelledby="plant-name">
          <div class="room">
            <Icon name="pin" />
            {plant().room}
          </div>
          <h1 id="plant-name">{plant().name}</h1>
          <p class="species">{plant().species}</p>

          <dl>
            <div>
              <dt>
                <Icon name="sun" />
                Light
              </dt>
              <dd data-explain={plant().advice} aria-label="Light preference" data-show-tell="light">
                {plant().light}
              </dd>
            </div>
            <div>
              <dt>
                <Icon name="drop" />
                Last watered
              </dt>
              <dd>{watered() ? 'Today' : date(current().last)}</dd>
            </div>
            <div>
              <dt>
                <Icon name="calendar" />
                Next soil check
              </dt>
              <dd aria-live="polite" classList={{ due: due() <= today }}>
                {due() <= today ? 'Due today' : date(due())}
              </dd>
            </div>
          </dl>

          <Show
            when={editing()}
            fallback={
              <div class="actions">
                <button
                  type="button"
                  class="primary"
                  data-show-tell="water"
                  data-question={watered() ? 'How do I undo today’s watering?' : 'How do I log a watering?'}
                  data-explain={
                    watered()
                      ? 'Remove today’s entry and restore the previous date.'
                      : 'Record today’s watering and move the next soil check forward.'
                  }
                  onClick={toggleWatering}
                >
                  <Icon name={watered() ? 'undo' : 'drop'} />
                  {watered() ? 'Undo watering' : 'Log watering'}
                </button>
                <button
                  type="button"
                  data-show-tell="schedule"
                  data-explain="Edit the time between soil checks for this plant."
                  onClick={() => {
                    setIntervalDays(current().interval)
                    setEditing(true)
                  }}
                >
                  <Icon name="edit" />
                  Schedule
                </button>
              </div>
            }
          >
            <div class="settings">
              <label for="days">Check soil every</label>
              <select
                id="days"
                aria-label="Watering interval"
                data-show-tell="interval"
                data-show-tell-presentation="anchor"
                data-explain="The gap between watering and the next soil check."
                value={interval()}
                onChange={(e) => setIntervalDays(+e.currentTarget.value)}
              >
                <For each={Array.from({ length: 30 }, (_, i) => i + 1)}>
                  {(n) => (
                    <option value={n}>
                      {n} {n === 1 ? 'day' : 'days'}
                    </option>
                  )}
                </For>
              </select>
            </div>
            <div class="actions">
              <button
                type="button"
                class="primary"
                data-show-tell="save"
                data-question="How do I save this schedule?"
                data-explain="Save this interval and recalculate the next soil check."
                onClick={() => save({ interval: interval() })}
              >
                Save schedule
              </button>
              <button type="button" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </Show>
        </section>
      </main>
    </>
  )
}

render(() => <Garden />, document.getElementById('garden')!)
