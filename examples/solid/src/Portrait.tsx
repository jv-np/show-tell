import { For } from 'solid-js'

function Monstera() {
  return (
    <g>
      <defs>
        <g id="split-leaf">
          <path
            fill="currentColor"
            fill-rule="evenodd"
            d="
            M0 0 C-34-53-93-14-80 34 Q-42 23-24 41 Q-47 32-77 49
            Q-75 72-60 84 L-17 66 Q-27 80-53 94 Q-44 111-30 119
            L-10 92 Q-13 112-21 126 Q-14 138 0 156 Q10 137 23 124
            L11 97 Q24 109 32 116 Q45 107 54 88 Q30 80 20 64
            Q39 75 61 77 Q76 65 78 41 Q50 35 32 39 Q48 24 80 27
            C91-17 32-49 0 0Z M-15 17 C-39-4-30 21-15 17Z M25 7 C39-5 36 17 25 7Z
            M-10 51 C-21 40-32 55-10 51Z M10 57 C19 41 27 51 10 57Z"
          />
          <path
            d="M0-1Q-3 60 0 151M0 31Q-17 6-57-6M0 28Q22 6 50 2M0 59Q-32 48-60 60M0 57Q26 44 62 58M0 86 38 94M0 84-35 99"
            fill="none"
            stroke="#f5db8f"
            stroke-width="2"
            opacity=".54"
          />
        </g>
      </defs>
      <path
        d="M241 375Q226 158 134 164M257 368Q254 183 335 128M246 370Q267 130 216 81M268 372Q298 233 388 240M239 377Q171 240 132 248M248 364Q222 186 241 173"
        fill="none"
        stroke="#234e3c"
        stroke-width="7"
      />
      <use href="#split-leaf" transform="translate(216 81) rotate(10) scale(.92 .71)" color="#4f7746" />
      <use href="#split-leaf" transform="translate(134 164) rotate(52) scale(.77 .7)" color="#34705c" />
      <use href="#split-leaf" transform="translate(335 128) rotate(-40) scale(.92 .85)" color="#144c42" />
      <use href="#split-leaf" transform="translate(388 240) rotate(-21) scale(.77 .72)" color="#658544" />
      <use href="#split-leaf" transform="translate(132 248) rotate(18) scale(.92 .8)" color="#123e35" />
      <use href="#split-leaf" transform="translate(241 173) rotate(-12) scale(1.02 1.04)" color="#23634c" />
    </g>
  )
}

function Calathea() {
  const stems = [-61, -33, 18, 43, 65, -16, 6]
  return (
    <g>
      <defs>
        <g id="prayer-leaf">
          <path d="M0 0C-101-38-41-140 0-176C60-124 82-40 0 0" fill="#194e44" />
          <For each={[-1, 1]}>
            {(side) => (
              <g transform={`scale(${side} 1)`}>
                <path
                  d="M0-13Q-42-37-42-70Q-14-56 0-31M0-43Q-48-67-46-102Q-22-98 0-61M0-78Q-42-105-32-127Q-17-119 0-97M0-105Q-28-132-17-146Q-6-139 0-120"
                  fill="#9fb761"
                />
                <path d="M0-22-32-56M0-53-37-91M0-89-25-116M0-119-11-136" stroke="#f8d48c" stroke-width="2" />
              </g>
            )}
          </For>
          <path d="M0 22V-169" stroke="#ef8c82" stroke-width="3" />
        </g>
      </defs>
      <For each={stems}>
        {(angle, i) => (
          <g
            transform={`translate(250 368) rotate(${angle}) scale(${i() > 4 ? 0.58 : Math.abs(angle) > 45 ? 0.79 : 1})`}
          >
            <path d="M0 10V-136" stroke="#431f31" stroke-width="6" />
            <use href="#prayer-leaf" y="-132" />
          </g>
        )}
      </For>
    </g>
  )
}

function Cactus() {
  const pads = [
    [248, 315, -8, 1.1],
    [167, 243, -37, 0.95],
    [307, 235, 31, 1.05],
    [113, 186, -19, 0.71],
    [248, 136, -17, 0.8],
    [368, 158, 30, 0.62]
  ]
  return (
    <g>
      <defs>
        <g id="pear">
          <ellipse rx="51" ry="82" fill="currentColor" stroke="#315738" stroke-width="3" />
          <path fill="#ffffff20" d="M-40-24Q-34-67 4-76Q-28-54-16 38Q-51 42-40-24" />
          <For each={[-50, -23, 4, 31, 58]}>
            {(y) => (
              <path
                d="M-5-4 0 0 5-4 M0 0V-7 M-28-11l4 4 5-4 M21-11l4 4 5-4"
                transform={`translate(0 ${y})`}
                stroke="#fff1ac"
                stroke-width="2.5"
                fill="none"
              />
            )}
          </For>
        </g>
        <g id="bud">
          <path d="M0 0Q-19-1-25-22L-9-17Q-10-36 0-38Q10-36 9-17L25-22Q20-1 0 0" fill="#d74820" />
          <path d="M0-4V-25M0-4-11-16M0-4 11-16" stroke="#ffd36b" stroke-width="3" />
        </g>
      </defs>
      <For each={pads}>
        {([x, y, angle, size], i) => (
          <use
            href="#pear"
            transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}
            color={i() % 2 ? '#779545' : '#4d7950'}
          />
        )}
      </For>
      <use href="#bud" transform="translate(231 76) rotate(-11)" />
      <use href="#bud" transform="translate(94 133) rotate(-32) scale(.8)" />
      <use href="#bud" transform="translate(397 119) rotate(30) scale(.68)" />
    </g>
  )
}

export const portraits = {
  Monstera: { plant: Monstera, sky: '#f1cda8', soil: '#dca981', pot: '#b8492e' },
  Calathea: { plant: Calathea, sky: '#e0c8da', soil: '#c19fb8', pot: '#773e5d' },
  Cactus: { plant: Cactus, sky: '#efdb83', soil: '#e0b75b', pot: '#2b6564' }
}

export function Portrait(props: { name: keyof typeof portraits }) {
  const { plant: Plant, sky, soil, pot } = portraits[props.name]
  return (
    <svg viewBox="0 0 500 510" aria-hidden="true" class="portrait">
      <path d="M46 469V232a204 204 0 1 1 408 0V469Z" fill={sky} />
      <path d="M46 388h408v81H46Z" fill={soil} />
      <circle cx="319" cy="118" r="61" fill="#fff2bd" />
      <path
        d="M46 178 189 35Q134 55 94 101L46 149ZM46 212 229 29Q216 29 204 32L46 190Z"
        fill="#fff"
        opacity=".25"
      />
      <ellipse cx="267" cy="450" rx="119" ry="13" fill="#452212" opacity=".18" />
      <ellipse cx="250" cy="358" rx="88" ry="14" fill="#533321" />
      <Plant />
      <path d="M166 357q84 19 168 0L312 444q-59 16-124 0Z" fill={pot} />
      <path d="M196 405q55 14 108 0M201 424q53 13 98 0" stroke="#fff0be" stroke-width="3" fill="none" />
      <For each={[206, 228, 250, 272, 294]}>
        {(x) => <circle cx={x} cy={424 - (250 - x) ** 2 / 310} r="4" fill="#fff0be" />}
      </For>
      <path d="M166 361q19 6 32 7l10 80-20-4Z" fill="#361d191f" />
      <path d="M159 355q88 18 182 0v24q-92 17-182 0Z" fill={pot} />
      <path d="M159 375q87 17 182 0" stroke="#542410" stroke-width="8" opacity=".16" fill="none" />
    </svg>
  )
}
