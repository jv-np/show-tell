# Integration guide

[Controls](#give-a-control-an-explanation) · [Walkthroughs](#connect-a-question-to-a-release) · [Themes](#author-a-theme) · [Browser support](#verification-and-limits)

## Give a control an explanation

After [installing Show-Tell](../README.md#quick-start), call the initializer in the browser once the application has mounted.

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

Mount once per document. Set `root` to an application element to scope discovery. Use `help.destroy()` when unmounting. See [Angular](../examples/angular/src/main.ts), [React](../examples/react/src/main.tsx) and [SolidJS](../examples/solid/src/main.tsx) for framework lifecycles.

## Connect a question to a release

The [Folio example](../examples/angular/src/main.ts) has an album picker and a print viewer. When the picker is already open, the first step asks the user to choose an album. Starting in the viewer skips that step.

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

### Guide a form

Inquiry always lifts a read-only preview. Its hover effects follow the pointer on a separate surface, so the area you can select stays aligned with the original control as it moves or resizes. Marks fit the painted label or the taller control inside an inline wrapper. A nested control remains selectable when you move the pointer over its parent.

The default theme checks the visible part of each target against the page beneath the help layer. Scroll a list under a sticky header or footer and the marks disappear as the controls are covered. Wheel input follows the scrollable panel under the pointer. Guided steps can still bring offscreen controls into view.

During a walkthrough, a standalone action stays lifted and accepts the original click. Editors, groups containing interactive controls, and controls in tables, menus or tab lists lift briefly and settle in place. You can start typing or clicking immediately. The animation yields to that input. A field that opens a popup on focus waits for the user to enter it. Opening a combobox hides the guide until the popup closes. While it is open, the control handles Escape first. Pointer presses on the guide stay inside it so that opening help can preserve a contextual toolbar.

Set `data-show-tell-presentation="anchor"` to request the in-place behavior explicitly, or `"lift"` for a standalone control that can move. Width alone never changes the interaction.

```html
<select data-show-tell="interval" data-show-tell-presentation="anchor"
        data-explain="Choose the number of days between checks." aria-label="Watering interval">
  <option>7 days</option>
  <option>10 days</option>
</select>
```

In the [plant journal](../examples/solid/src/main.tsx), choosing **Schedule** mounts the select. The walkthrough waits for it. **Next** leads to the real save button, and saving can remove the form immediately.

| When a step depends on… | Use |
| --- | --- |
| A panel that opens after a click | `{ target: 'schedule', advance: 'click' }` followed by a required step for the field. |
| A native value change | `{ target: 'interval', advance: 'change' }`. Use a manual step for a component that doesn't emit a DOM change event. |
| An optional field that might be hidden | `{ target: 'reminder', ifAvailable: true }`. The guide skips this step if the field is unavailable when reached. |
| Data that is still loading | A required target, optionally with `prepare(signal)`. Set `timeout` for the expected wait. |

Mark a group with `aria-busy="true"` while its fields load. A required step waits for that attribute to clear before showing the group. When a manual step leads directly to a required click on a named button already on the page, **Next** follows the button’s disabled state. Changing a selection can enable the action without restarting the step.

**Back** lets someone revise their choices until they click the action. It preserves edits and stops at completed actions, change steps and preparation boundaries. The small **?** returns to the current help menu. The default renderer remembers a search while a matching question is still available.

After a click or change, the guide gives an immediately following optional named control up to 450 ms to appear. This accommodates animated disclosures. Use a required step for data that must load before the walkthrough can continue.

For optional steps, a string target lets progress respond as fields appear or disappear. A resolver used with `ifAvailable` can run when progress is calculated. Keep it free of side effects. When the remaining path still depends on a future action, the card shows the current step number until it can give a total.

### Fit an existing application

Pass `discover(root)` to supply the current list of `Control` objects when the host uses wrapper components, dialogs or inactive panels. Return the real element, a label and an explanation. Include an ID and question to offer it in the menu. An optional `steps` array turns that question into a walkthrough. Set `presentation: 'anchor'` to highlight a control in place, for example when a form field opens an overlay of its own.

Use `createTheme({ messages, searchLabel })` to localize the default UI. The exported `Messages` type covers navigation, accessible names, empty states and step numbering. Set `click`, `change`, `noMatches` and `step(number)` alongside `progress(current, total)` to translate action hints and conditional progress. A search label enables filtering on menus with more than six questions. A release with `tutorial: { kind: 'inquiry' }` introduces inquiry directly.

## Author a theme

The entry package composes [the headless core](../packages/core/src/types.ts) with [the default theme](../packages/default/src/index.ts). All built-ins use the same public interfaces as an external theme.

```ts
import { createTheme, showTell } from 'show-tell'
import crane from 'show-tell/themes/crane'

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

**Compose.** Supply any subset of `surfaces` to change individual views. The default renderer uses an open shadow root. Style it with `css`, set `scale`, `duration` (milliseconds) or `margin` (pixels), or supply a `scene(stage, signal, context)`. The stage sits behind the real control. Its CSS properties include the displayed size (`--w`, `--h`), the offset to the original position (`--dx`, `--dy`) and the inverse scale (`--ratio`). The context supplies the element, its origin and the inquiry flag. The origin is a layout placeholder for a lifted action and the element itself for a preview or in-place step. The in-place stage has the `docking` class and clears as soon as the entrance finishes or editing starts. For custom inquiry effects, style `.mark.active .rim`. Keep transforms on the rim so the button retains its hit area. The `--tilt` multiplier softens perspective on large surfaces and goes to zero with reduced motion. See [Claw machine](../packages/themes/src/crane.ts) and its [shared choreography](../packages/themes/src/theme.ts).

**Replace.** Import `createShowTell` and the `Theme` type from `show-tell/core` for full rendering control. A theme receives an API once and returns a function called for each view. Render into `api.host`. Use the view's abort signal for temporary effects, and `api.signal` for resources shared across views. `watchBounds(element, signal, callback)` follows a moving element. The core has no dependency on the default renderer.

| View | Renderer responsibility |
| --- | --- |
| `closed` | Offer `api.menu()` and optionally signal unread news. |
| `menu` | Display the available questions. Use `api.start(id)`, `api.inquire()` or `api.news()`. |
| `inquiry` | Provide accessible selection targets for the listed controls. Call `api.inspect(element)`. |
| `focus` | Present the explanation. Keep inspection read-only. For manual steps offer `api.next()`. If present, `view.nextAction` is the button whose disabled state should also disable **Next**. Offer `api.previous()` whenever `view.canGoBack` is true. Use `view.question` for the goal and `view.provisional` to distinguish an estimated total. Leave real interactions to the application. |
| `news` | Render release content as text. Open the referenced tutorial with `api.start(id)`. |
| `waiting`, `unavailable` | Allow cancellation and offer `api.retry()` after failure. |

Provide a way to call `api.close()`, restore focus, support keyboard and touch, and respect reduced motion. Themes are trusted application code. See the [design](../DESIGN.md) for the interaction principles.

## Verification and limits

Run `npx playwright install chromium --only-shell` once, then `npm test`. The suite builds the packages and sites, exercises them in Chromium, and installs the release archive in a temporary consumer outside the workspace. Set `CHROMIUM_PATH` to use an existing executable.

The examples target modern browsers. The default theme paints inert previews from text, form state, basic SVG shapes, loaded images and canvases. It preserves generated text and icon-font glyphs from `::before` and `::after`, including ligatures. Passwords are masked. Closed shadow trees, embedded documents, CSS background images, non-text generated content and external SVG references may need a custom preview. A guided lift uses the Popover API to keep the real control in its framework tree, with a temporary layout placeholder. Without native popovers, fixed positioning can be clipped by ancestors. Attribute discovery searches the supplied root's light DOM. The core does not navigate across full document reloads or discover controls inside nested shadow roots or iframes. Test custom overlays and heavily styled controls in the application that owns them.
