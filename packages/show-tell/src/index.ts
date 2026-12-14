import { createShowTell, type Options } from '@show-tell/core'
import { original } from '@show-tell/default'

export * from '@show-tell/core'
export * from '@show-tell/default'

export function showTell(options: Omit<Options, 'theme'> & Partial<Pick<Options, 'theme'>> = {}) {
  return createShowTell({ ...options, theme: options.theme ?? original })
}
