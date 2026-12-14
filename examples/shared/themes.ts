import { createTheme, original, type Theme, type ThemeOptions } from 'show-tell'

const styles: Record<string, () => Promise<{ default: ThemeOptions }>> = {
  Impact: () => import('@show-tell/themes/impact'),
  'Field notes': () => import('@show-tell/themes/notes'),
  Sonar: () => import('@show-tell/themes/sonar'),
  'a giant green frog': () => import('@show-tell/themes/frog'),
  'The Black Box': () => import('@show-tell/themes/box'),
  'A machine that makes the clouds move.': () => import('@show-tell/themes/sky'),
  'Claw machine': () => import('@show-tell/themes/crane'),
  'Rose window': () => import('@show-tell/themes/glass'),
  Mixtape: () => import('@show-tell/themes/mix'),
  'The Cat with the Yellow Heart': () => import('@show-tell/themes/cat'),
  'A tiny boat rides a river.': () => import('@show-tell/themes/boat'),
  'The Black Hole': () => import('@show-tell/themes/hole')
}

export const themeNames = ['Original', ...Object.keys(styles)]

export async function loadTheme(name: string): Promise<Theme> {
  return name === 'Original' ? original : createTheme((await styles[name]()).default)
}
