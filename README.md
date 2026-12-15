<h1 align="center">
  <img src="docs/wordmark.svg" alt="Show-Tell" width="860">
</h1>

<p align="center">
  <strong>Give people a way to ask your interface a question.</strong><br>
  Show-Tell lifts the real control off the page, explains it, and lets them use it right there.
</p>

<p align="center">
  <a href="https://github.com/jv-np/show-tell/releases/latest">Download</a> ·
  <a href="docs/guide.md">Integration guide</a> ·
  <a href="DESIGN.md">Design notes</a> ·
  <a href="LICENSE">BSD-3-Clause</a>
</p>

<p align="center">
  <img src="docs/walkthrough.gif" alt="A Stillroom walkthrough lifts Schedule, guides a change from 7 to 10 days, then lifts Save schedule." width="860">
</p>

One little **?** answers three different questions.

| Question | What happens |
| --- | --- |
| “How do I do that?” | Pick a question about the current screen and follow the highlighted controls. |
| “What does this do?” | Choose **What's this?** and point to it. The first click explains the button without activating it. |
| “What changed?” | Open **What's new** and choose **Show me how** on a release note. |

[Quick start](#quick-start) · [Changelog](#turn-a-release-note-into-a-walkthrough) · [Themes](#give-a-control-a-different-entrance) · [Examples](#run-the-examples) · [Contributing](#contributing)

## Quick start

Install the [v0.2.3 release](https://github.com/jv-np/show-tell/releases/tag/v0.2.3) in a browser project. The package includes TypeScript declarations and has zero runtime dependencies.

```sh
npm install https://github.com/jv-np/show-tell/releases/download/v0.2.3/show-tell-0.2.3.tgz
```

Give an existing button an explanation and a question.

```html
<button
  data-show-tell="favorite"
  data-explain="Press the heart to keep this print in Favorites. Press it again to undo."
  data-question="How do I save a favorite?"
>
  ♡ Favorite
</button>
```

Mount Show-Tell once, after the page renders.

```js
import { showTell } from 'show-tell'

const help = showTell()
```

Open **? → How do I save a favorite?** The button lifts into focus. Its original click handler still runs. Press **Escape** to leave, or try **What's this?** to inspect it without changing anything.

Try **What's this?** on a whole row or a group of fields. The preview lifts without activating anything. In a walkthrough, standalone actions stay lifted. Editors and groups lift briefly, then settle back where you can use them. Add `data-show-tell-presentation="anchor"` to keep a custom widget in place.

The help menu starts closed. As your app mounts and hides controls, the questions follow. Call `help.destroy()` when your app unmounts.

## Turn a release note into a walkthrough

Use the same ID in the button and the release. Replace the initializer above with this one.

```js
const help = showTell({
  storageKey: 'gallery.releases',
  releases: [{
    id: 'favorites-v1',
    title: 'Keep your favorite prints',
    body: 'Save a print without moving it out of its album.',
    tutorial: 'favorite'
  }]
})
```

**What's new → Show me how** now leads to the heart. For a longer task, [define a sequence of steps](docs/guide.md#connect-a-question-to-a-release) that waits for clicks, selections or controls that appear later.

## Give a control a different entrance

A claw can pick it up. A frog can catch it. A tiny riverboat can carry it across the screen. Each theme controls how a walkthrough moves, reacts and settles back into place.

```js
import { createTheme } from 'show-tell'
import crane from 'show-tell/themes/crane'

help.setTheme(createTheme(crane))
```

Load any of the twelve optional themes on demand. Start from a [built-in scene](packages/themes/src), [replace one part of the UI](docs/guide.md#author-a-theme), or build a renderer using just `show-tell/core`. The built-ins use the same API you get.

[Watch a claw machine pick up a button](docs/show-tell.gif)

## Run the examples

Clone this repo and use Node.js 22.12+ in the 22.x line with npm.

```sh
git clone https://github.com/jv-np/show-tell.git
cd show-tell
npm ci
npm run build
npm run preview
```

| Example | Try this | Source |
| --- | --- | --- |
| [Folio](http://127.0.0.1:4173/angular/) · Angular | Open **Albums → ? → What's new**. Choose a new cover and reload the page. | [Album browser](examples/angular/src/main.ts) |
| [Looproom](http://127.0.0.1:4173/react/) · React | Start the drum machine. Ask how to load a new beat while the loop plays. | [Sequencer](examples/react/src/main.tsx) |
| [Stillroom](http://127.0.0.1:4173/solid/) · SolidJS | Change a watering interval using the real select and save the schedule. | [Plant journal](examples/solid/src/main.tsx) |

Each example has a theme picker. For the earliest design experiment, download and open the [standalone prototype](example.html).

## Contributing

[Open an issue](https://github.com/jv-np/show-tell/issues) with a small reproduction, the browser you tried and what you expected the control to do. For a new interaction, include a screen recording or a runnable example if you can.

To work on one site, run `npm run angular`, `npm run react` or `npm run solid` after building the packages. Run `npm run build:packages` after library edits.

```sh
npx playwright install chromium --only-shell
npm test
npm run pack:release
```

The browser tests exercise the three apps and install the release in an isolated project. The last command writes the installable archive to `dist/`. Read the [design notes](DESIGN.md) and [browser limitations](docs/guide.md#verification-and-limits) before changing how controls move or receive focus.

## License

[BSD 3-Clause](LICENSE) © 2026 jv.n
