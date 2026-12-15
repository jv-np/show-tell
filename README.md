# Show-Tell

Give an application contextual help and a changelog. A single HTML annotation can answer “What does this do?” and “How do I do this?” The same walkthrough can open from a release note.

## Try the examples

Use Node 22.12 or newer in the Node 22 series and npm. From the repository root, run

```sh
npm ci
npm run build
npm run preview
```

| Site | Try it |
| --- | --- |
| [Folio · Angular](http://127.0.0.1:4173/angular/) | Choose **Albums**, then **? → What's new → Show me how**. Open the album, select a print, advance and set the cover. Reload to check the result. |
| [Looproom · React](http://127.0.0.1:4173/react/) | Choose **? → How do I load a new beat?**. Open the pattern bank, pick Breakbeat and try playback. |
| [Stillroom · SolidJS](http://127.0.0.1:4173/solid/) | Choose **? → How do I change the watering interval?**. Use the actual select, advance and save the schedule. |

Try **What's this?** on a control before using its guided question. Inquiry should leave the application state unchanged. Press Escape to dismiss. Each site has a theme picker. The twelve alternatives load on demand.

After building the packages, run an individual dev server with `npm run angular`, `npm run react` or `npm run solid`. Rebuild library changes with `npm run build:packages`. The original [standalone prototype](example.html) is preserved for comparison.

## Give a control an explanation

The examples use local npm workspaces. The package names below refer to those builds. No registry publication is required. Call the initializer in a browser after mounting your application.

```html
<button data-show-tell="favorite"
        data-explain="Save this print to your favorites. Press again to undo."
        data-question="How do I save a favorite?">
  Favorite
</button>
```

```ts
import { showTell } from 'show-tell'

const help = showTell()
```

The host owns the button's action. `data-explain` alone enables inquiry. Add `data-question` to generate a single-step walkthrough. Use `data-show-tell` to give the control a stable name. Hidden or inert controls stay out of discovery. Disabled controls can be explained but won't generate actionable questions.

Mount once per document. Set `root` to an application element to scope discovery. Use `help.destroy()` when unmounting. See [Angular](examples/angular/src/main.ts), [React](examples/react/src/main.tsx) and [SolidJS](examples/solid/src/main.tsx) for framework lifecycles.

## Connect a question to a release

```ts
const help = showTell({
  storageKey: 'prints.latest-release',
  tutorials: [{
    id: 'change-cover',
    question: 'How do I change the album cover?',
    steps: [
      { target: 'album', advance: 'click', skip: () => !!document.querySelector('[data-show-tell="prints"]') },
      { target: 'prints', text: 'Choose a print or keep your current selection.' },
      { target: 'cover', advance: 'click', text: 'Use this print as your album cover.' }
    ]
  }],
  releases: [{
    id: 'covers',
    title: 'Custom album covers',
    body: 'Choose any print without changing the order.',
    tutorial: 'change-cover'
  }]
})
```

- Supply releases newest first. Opening **What's new** marks the latest ID as read for this instance. A unique `storageKey` persists it in local storage when available.
- A tutorial's optional `when()` controls availability. An explicit tutorial takes precedence over an automatic question of the same ID. Use unique names or a target resolver such as `() => document.querySelector<HTMLElement>('.selected button')` for repeated controls.
- Steps default to **Next** or **Done**. Use `advance: 'click'` or `'change'` to follow the actual event. `skip()` avoids redundant work. The host decides how to preserve and navigate its own state.
- A step can provide `prepare(signal)` for asynchronous preparation. Honor cancellation. The core observes DOM changes while waiting for the target. A missing target offers a retry after `timeout` milliseconds (default 5000). Call `help.refresh()` for context changes outside the DOM.
- Use `help.menu()`, `help.start(id)` and `help.close()` for programmatic control. Call `help.setTheme(theme)` to replace the renderer.

### Fit an existing application

Pass `discover(root)` to supply the current list of `Control` objects when the host uses wrapper components, dialogs or inactive panels. Return the real element, a label and an explanation. Include an ID and question to offer it in the menu. An optional `steps` array turns that question into a walkthrough. Set `presentation: 'anchor'` to highlight a control in place, for example when a form field opens an overlay of its own.

Use `createTheme({ messages, searchLabel })` to localize the default UI. The exported `Messages` type covers navigation, accessible names, empty states and step numbering. A search label enables filtering on menus with more than six questions. A release with `tutorial: { kind: 'inquiry' }` introduces inquiry directly.

## Author a theme

The entry package composes [the headless core](packages/core/src/types.ts) with [the default theme](packages/default/src/index.ts). All built-ins use the same public interfaces as an external theme.

```ts
import { createTheme, showTell } from 'show-tell'
import crane from '@show-tell/themes/crane'

const help = showTell({
  theme: createTheme({
    ...crane,
    css: crane.css + ':host { --accent: #ffd35a }',
    surfaces: {
      closed(view, api) {
        const launcher = document.createElement('button')
        launcher.className = 'launcher'
        launcher.textContent = '?'
        launcher.setAttribute('aria-label', view.unread ? 'Help and updates' : 'Help')
        launcher.onclick = api.menu
        return launcher
      }
    }
  })
})
```

**Compose.** Supply any subset of `surfaces` to change individual views. The default renderer uses an open shadow root. Style it with `css`, set `scale`, `duration` (milliseconds) or `margin` (pixels), or supply a `scene(stage, signal, context)`. The stage sits behind the real control. Its CSS properties include the displayed size (`--w`, `--h`), the offset to the original position (`--dx`, `--dy`) and the inverse scale (`--ratio`). The context supplies the element, its layout placeholder and the inquiry flag. See [Claw machine](packages/themes/src/crane.ts) and its [shared choreography](packages/themes/src/theme.ts).

**Replace.** Import `createShowTell` and the `Theme` type from `@show-tell/core` for full rendering control. A theme receives an API once and returns a function called for each view. Render into `api.host`. Use the view's abort signal for temporary effects, and `api.signal` for resources shared across views. `watchBounds(element, signal, callback)` follows a moving element. The core has no dependency on the default renderer.

| View | Renderer responsibility |
| --- | --- |
| `closed` | Offer `api.menu()` and optionally signal unread news. |
| `menu` | Display the available questions. Use `api.start(id)`, `api.inquire()` or `api.news()`. |
| `inquiry` | Provide accessible selection targets for the listed controls. Call `api.inspect(element)`. |
| `focus` | Present the explanation. Keep inspection read-only. Offer `api.next()` only for manual steps. Leave real interactions to the application. |
| `news` | Render release content as text. Open the referenced tutorial with `api.start(id)`. |
| `waiting`, `unavailable` | Allow cancellation and offer `api.retry()` after failure. |

Provide a way to call `api.close()`, restore focus, support keyboard and touch, and respect reduced motion. Themes are trusted application code. See the [design](DESIGN.md) for the interaction principles.

## Verification and limits

Run `npx playwright install chromium --only-shell` once, then `npm test`. The suite builds the packages and sites, exercises them in Chromium, and packs and installs the packages into a temporary consumer outside the workspace. Set `CHROMIUM_PATH` to use an existing executable.

The examples target modern browsers. In inquiry and during the return animation, the default theme draws an inert representation of text and basic SVG shapes. Complex content such as canvas, embedded media and custom elements may need its own theme. A guided lift uses the Popover API to keep the real control in its framework tree, with a temporary layout placeholder. Without native popovers, fixed positioning can be clipped by ancestors. Attribute discovery searches the supplied root's light DOM. The core does not navigate across full document reloads or discover controls inside nested shadow roots or iframes. Test custom overlays and heavily styled controls in the application that owns them.
