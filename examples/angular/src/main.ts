import {
  Component,
  ElementRef,
  afterNextRender,
  inject,
  provideZonelessChangeDetection,
  signal,
  DestroyRef
} from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { showTell, type ShowTell } from 'show-tell'
import { loadTheme, themeNames } from '../../shared/themes'
import { Print, prints } from './print'

@Component({
  selector: 'folio-app',
  imports: [Print],
  templateUrl: './app.html'
})
class Folio {
  readonly prints = prints
  readonly themes = themeNames
  readonly albums = [
    { name: 'Coastal studies', pieces: [0, 1, 2] },
    { name: 'Quiet shores', pieces: [3, 4, 5] }
  ]
  readonly album = signal(0)
  readonly selected = signal(0)
  readonly library = signal(false)
  readonly favorites = signal<number[]>([])
  readonly covers = signal([1, 4])
  private help?: ShowTell

  constructor() {
    const root = inject(ElementRef<HTMLElement>).nativeElement
    try {
      const saved = JSON.parse(localStorage.getItem('folio.preferences') ?? 'null')
      if (saved?.favorites?.every?.((n: number) => prints[n])) this.favorites.set(saved.favorites)
      if (
        saved?.covers?.length === 2 &&
        saved.covers.every((n: number, i: number) => this.albums[i].pieces.includes(n))
      )
        this.covers.set(saved.covers)
    } catch {}
    afterNextRender(() => {
      this.help = showTell({
        root,
        storageKey: 'folio.releases',
        tutorials: [
          {
            id: 'change-cover',
            question: 'How do I change the album cover?',
            steps: [
              {
                target: 'album',
                text: 'Open this album to choose its cover.',
                advance: 'click',
                skip: () => !this.library()
              },
              {
                target: 'prints',
                text: 'Choose a print from the strip. You can also keep the current selection.'
              },
              {
                target: 'cover',
                text: 'Use this print as the album thumbnail. The order stays the same.',
                advance: 'click'
              }
            ]
          }
        ],
        releases: [
          {
            id: 'covers',
            title: 'Your album, your cover',
            date: 'December 14',
            body: 'Use any print on the front of an album. Your other prints stay in order.',
            tutorial: 'change-cover'
          },
          {
            id: 'favorites',
            title: 'Save your favorites',
            date: 'November 8',
            body: 'Mark a print with the heart to find it in the strip. Your picks stay on this device.'
          }
        ]
      })
    })
    inject(DestroyRef).onDestroy(() => this.help?.destroy())
  }

  open(index: number) {
    if (index !== this.album()) {
      this.album.set(index)
      this.selected.set(this.albums[index].pieces[0])
    }
    this.library.set(false)
  }

  toggle() {
    this.favorites.update((current) =>
      current.includes(this.selected())
        ? current.filter((n) => n !== this.selected())
        : [...current, this.selected()]
    )
    this.save()
  }

  setCover() {
    this.covers.update((ids) => ids.map((id, i) => (i === this.album() ? this.selected() : id)))
    this.save()
  }

  save() {
    try {
      localStorage.setItem(
        'folio.preferences',
        JSON.stringify({ favorites: this.favorites(), covers: this.covers() })
      )
    } catch {}
  }

  async switchTheme(select: HTMLSelectElement) {
    const name = select.value
    const theme = await loadTheme(name)
    if (select.value === name) this.help?.setTheme(theme)
  }
}

bootstrapApplication(Folio, { providers: [provideZonelessChangeDetection()] })
