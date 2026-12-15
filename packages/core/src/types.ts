export type Target = string | (() => HTMLElement | null)

export interface Step {
  target: Target
  text?: string
  advance?: 'click' | 'next' | 'change'
  ifAvailable?: boolean
  skip?: () => boolean
  prepare?: (signal: AbortSignal) => void | Promise<void>
}

export interface Tutorial {
  id: string
  question: string
  when?: () => boolean
  steps: readonly Step[]
}

export interface Release {
  id: string
  title: string
  body: string
  date?: string
  tutorial?: string | { kind: 'inquiry' }
}

export interface Question {
  id: string
  question: string
}

export interface Control {
  element: HTMLElement
  label: string
  explanation: string
  id?: string
  question?: string
  steps?: readonly Step[]
  presentation?: 'lift' | 'anchor'
}

export type View =
  | { kind: 'closed'; unread: boolean }
  | { kind: 'menu'; questions: Question[]; canInspect: boolean; unread: boolean }
  | { kind: 'news'; releases: readonly Release[] }
  | { kind: 'inquiry'; controls: Control[] }
  | { kind: 'waiting'; question: string }
  | { kind: 'unavailable'; question: string }
  | {
      kind: 'focus'
      control: Control
      question?: string
      canGoBack?: boolean
      nextAction?: HTMLElement
      provisional?: boolean
      advance: 'inspect' | 'click' | 'change' | 'next'
      index: number
      total: number
    }

export interface ThemeAPI {
  host: HTMLElement
  signal: AbortSignal
  menu(): void
  news(): void
  inquire(): void
  inspect(element: HTMLElement): void
  start(id: string): void
  previous(): void
  next(): void
  retry(): void
  close(): void
}

export type Theme = (api: ThemeAPI) => (view: View, signal: AbortSignal) => void

export interface Options {
  root?: HTMLElement
  discover?: (root: HTMLElement) => readonly Control[]
  tutorials?: readonly Tutorial[]
  releases?: readonly Release[]
  storageKey?: string
  timeout?: number
  theme: Theme
}

export interface ShowTell {
  start(id: string): void
  close(): void
  menu(): void
  refresh(): void
  setTheme(theme: Theme): void
  destroy(): void
}
