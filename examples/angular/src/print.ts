import { Component, input } from '@angular/core'

export const prints = [
  {
    name: 'North Point',
    sky: '#f5d7a6',
    sun: '#f35930',
    far: '#84a397',
    sea: '#328b8d',
    land: '#175863',
    ink: '#102f40'
  },
  {
    name: 'Night crossing',
    sky: '#7994c7',
    sun: '#fff2cb',
    far: '#546ca2',
    sea: '#42558c',
    land: '#283c69',
    ink: '#161f42'
  },
  {
    name: 'Cape Ember',
    sky: '#ffd7bb',
    sun: '#ff8258',
    far: '#d4826b',
    sea: '#bb5959',
    land: '#8a3848',
    ink: '#422037'
  },
  {
    name: 'The narrows',
    sky: '#ebedcb',
    sun: '#f4b244',
    far: '#a2c7ae',
    sea: '#5daead',
    land: '#206d70',
    ink: '#113d41'
  },
  {
    name: 'Blue ridge',
    sky: '#d8eaf1',
    sun: '#f6a04b',
    far: '#93b6d7',
    sea: '#557baa',
    land: '#2e5180',
    ink: '#1a3249'
  },
  {
    name: 'Last light',
    sky: '#ffc5a2',
    sun: '#fff5ba',
    far: '#e59387',
    sea: '#bd778c',
    land: '#815077',
    ink: '#452d56'
  }
]

@Component({
  selector: 'folio-print',
  template: ` @let p = prints[index()];
    <svg viewBox="0 0 800 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path [attr.fill]="p.sky" d="M0 0h800v540H0z" />
      <circle
        [attr.cx]="index() % 2 ? 540 : 216"
        [attr.cy]="151 + index() * 19"
        [attr.r]="index() === 1 ? 52 : 98"
        [attr.fill]="p.sun"
      />
      <path
        [attr.fill]="p.far"
        d="M0 179Q85 190 138 247L259 315H0ZM800 98 758 101 718 136 647 162 595 224 505 266 392 299H800Z"
      />
      <path [attr.fill]="p.sea" d="M0 295h800v245H0z" />
      <g [attr.fill]="p.sky" opacity=".64">
        @for (n of waves; track n) {
          <rect
            [attr.x]="(n * 97 + index() * 8) % 800"
            [attr.y]="301 + ((n * 67) % 219)"
            [attr.width]="4 + (n % 8) * 7"
            height="1.7"
          />
        }
      </g>
      <g [attr.transform]="index() % 2 ? 'translate(800 0) scale(-1 1)' : null">
        <path
          [attr.fill]="p.land"
          d="M0 124 91 167 110 221 184 243 224 283 321 314 338 347 395 359 463 376 0 381ZM800 189 765 206 699 267 630 283 603 315 526 323 800 327Z"
        />
        <path
          [attr.fill]="p.ink"
          d="M0 200 56 221 105 297 174 322 208 392 354 438 412 444 438 472 597 503 636 540H0ZM800 301 765 346 685 356 646 436 561 462 503 540H800Z"
        />
        @switch (index() % 3) {
          @case (0) {
            <g transform="translate(339 136)">
              <path [attr.fill]="p.ink" d="M-125 211 -65 176 -20 168 24 153 58 191 106 195 147 219Z" />
              <path fill="#fff2cc" d="M-13 40h26l10 131h-46Z" />
              <path fill="#e04929" d="M-15 62h30l2 24h-34ZM-19 111h38l2 25h-42Z" />
              <path
                [attr.fill]="p.ink"
                d="M-22 42v-6h44v6ZM-13 36V12h26v24ZM-20 12 0-5 20 12ZM-4 171v-16h8v16Z"
              />
              <path fill="#ffcb5c" d="M-7 17H7v15H-7Z" />
              <path stroke="#fff4b4" stroke-width="2" d="M0-4V-14" />
            </g>
          }
          @case (1) {
            <g transform="translate(458 391)">
              <path fill="#fff3d0" d="M-4-154V-12H-90Q-43-64-4-154ZM5-120 68-12H5Z" />
              <path [attr.fill]="p.ink" d="M-100-6H88L67 11H-79Z" />
              <path fill="#e75332" d="M6-152h34L6-132Z" />
            </g>
          }
          @default {
            <path [attr.fill]="p.ink" d="M228 363 310 102 378 239 416 186 509 359Z" />
            <path [attr.fill]="p.far" d="M287 176 310 102 349 182 315 154 312 194 303 159Z" />
            <path [attr.fill]="p.land" d="M310 102 378 239 416 186 509 359 409 310 378 344Z" />
          }
        }
      </g>
      <path
        d="M396 119q12-7 23 4 5-13 21-13m11-29q9-3 14 4 5-9 14-9m-38 73q6-4 12 2 4-7 10-7"
        fill="none"
        [attr.stroke]="p.ink"
        stroke-width="3"
      />
    </svg>`
})
export class Print {
  readonly index = input.required<number>()
  readonly prints = prints
  readonly waves = Array.from({ length: 118 }, (_, i) => i)
}
