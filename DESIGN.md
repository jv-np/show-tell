# Show-Tell

Show-Tell is a small toolkit that brings contextual tutorials and a changelog together in one package. People can discover a feature when it ships, learn how to use it while they work, and find the same help again weeks later.

The unit of a tutorial is a question. **Stop as soon as the question is answered.** Sometimes that takes a single highlight. Sometimes it takes a few steps across screens.

## Two ways to ask for help

In the default theme, a friendly, round **?** button opens a menu that starts closed. It offers **What's this?**, a short list of questions relevant to the current screen, and **What's new**.

Imagine someone browsing a collection of prints. They recognize a heart icon but wonder what clicking it will do. Someone else wants to save a favorite and has no idea where to start. The same control can help them both.

### Tell me · “What does this do?”

Choose **What's this?** to enter inquiry mode. Controls with explanations draw attention to themselves. Pick the heart and it lifts off the page with a short answer.

> **Favorite**
>
> Save this print to your favorites. Press the heart again to remove it.

**Asking about an action must never perform it.** The print is still in its original state. Even a delete button should feel safe to explore. Dismiss the explanation to return to the application.

### Show me · “How do I save a favorite?”

Choose the question from the help menu. Show-Tell brings the same heart into focus. This time the real control is interactive. Someone who only needed to find it can dismiss the guidance. Someone ready to save the print can press the heart right there.

The questions change with the work at hand. An album editor might offer **How do I change the album cover?** Back in the library, **How do I create an album?** makes more sense.

## Behavioral themes

The lift is Show-Tell's signature gesture. It should feel like someone picked up a piece of the interface to show it to you. You should also come away knowing where to find it again.

A **behavioral theme** choreographs the whole encounter, from the first hint that a control can be explored to the moment it settles back into place. A theme can give the control a sense of weight, choose how its surface catches the light, react to input and use optional sound.

The real control is part of the scene. Imagine a claw machine picking up a heart icon, then picking up a wide **Set as cover** button. The jaws should open farther for the wider button, touch its edges before lifting and let go only once it lands.

### One interaction, two interpretations

| Phase | Original | Claw machine |
| --- | --- | --- |
| Discovery | Explainable controls pulse in sequence. | Arcade lights chase around the available controls. |
| Preview | The control tilts toward the pointer and catches the light. | The claw lines up over the control and opens to fit it. |
| Detachment | The page recedes as the control springs forward in 3D. | The jaws close around the edges and the cable pulls taut. |
| Presentation | A beam connects the floating control to its original position. | The prize swings briefly, then steadies beside its explanation. |
| Interaction | The surface responds to the pointer while the label stays readable. | The grip shifts slightly as the user presses the button during a walkthrough. |
| Return | The control settles back into its outline. | The claw lowers the prize into its slot, releases it and retracts. |

These are design targets. A useful way to judge a theme is to watch someone discover, use and dismiss help on several different controls. A convincing lift can still feel unfinished if the effect vanishes abruptly on dismissal.

### What stays the same

Show-Tell owns the questions, explanations, target selection and tutorial progression. The host application owns the control's action. Switching themes should require no changes to the application's markup or tutorial definitions.

- **Inquiry stays safe.** A theme may react to a selection, but asking about a control must never activate it. During a walkthrough, the real control remains usable.
- **Guidance stays legible.** Keep the explanation, the control and its original location easy to identify. Decorations must leave the target and dismissal controls accessible.
- **Input stays flexible.** Give keyboard focus a clear preview. Touch users can select a control directly. Preserve the same information with reduced motion or sound off.
- **Dismissal stays immediate.** Escape or close should give control back to the user even halfway through a lift. Any remaining effects should clear without blocking the application.

## A headless core and a public theme API

**Themes can render every part of Show-Tell.** The default theme supplies a complete experience out of the box. Its round help button, menu, inquiry cursor, highlights, explanation panels, tutorial controls and changelog are all replaceable.

Imagine a little guide who lives in the corner of the application. Clicking the guide brings up questions as dialogue choices. Pick one and the guide walks over to the relevant control, points at it and explains it in a speech bubble. The same guide can bring news of a release and offer to demonstrate it. The application still uses the same HTML attributes and tutorial definitions.

### Who owns what

| Owner | Responsibilities |
| --- | --- |
| Host application | Supplies content and context, owns its controls and performs their actions. |
| Headless core | Discovers targets, tracks the current interaction, exposes relevant content and available actions, enforces inquiry safety, advances tutorials and coordinates cancellation and cleanup. |
| Theme | Renders the interface, connects user input to core actions and choreographs the interaction. It preserves accessible names, keyboard operation and focus behavior across its chosen presentation. |

For example, the core makes the current questions available and accepts a selection. A theme can render those questions as a menu or dialogue choices. Either way, the core resolves the selected question to the same tutorial. The theme can follow the target as it moves and react when the step ends or is cancelled.

### Build the defaults through the public API

**Every built-in theme uses the same public API as a community theme, starting with the first one we build.** A built-in theme should be extractable into an independent package without changing the core or importing private internals.

Use the built-ins to test that boundary. If the claw needs to know how wide to open, expose the target's bounds through the public API. The theme decides how to move the jaws. If a step ends halfway through the grab, the core signals cancellation and the theme releases its scenery. A good check is to run that interaction with the theme installed as an external package.

### Choose how much to customize

- **Adjust the defaults.** Change colors, typography or motion intensity.
- **Compose a theme.** Replace one surface or gesture, such as the lift, and reuse the rest of the default experience.
- **Render everything.** Supply a complete interface and keep theme-specific state across phases. A character can follow the user from the help menu into a walkthrough.

Themes can bring their own rendering tools, including SVG, Canvas or WebGL. Applications should only pay the dependency cost of the themes they use. The exact API names and composition mechanism remain open.

## Author once, use in several places

Show-Tell should be opinionated about defaults and easy to adopt one control at a time. Start with ordinary HTML and aim for a framework-independent core.

```html
<button
  data-show-tell="favorite"
  data-explain="Save this print to your favorites. Press the heart again to remove it."
  data-question="How do I save a favorite?"
>
  Favorite
</button>
```

Each attribute has a job.

| Attribute | What it enables |
| --- | --- |
| `data-explain` | A short answer for **What's this?**. This alone should be useful. |
| `data-question` | Adds a question to the contextual menu. Choosing it automatically creates a single-step tutorial using the control and its explanation. |
| `data-show-tell` | Gives the control a stable name that a longer tutorial or changelog entry can reference. |
| `data-show-tell-presentation="anchor"` | Frames a control in place when its position matters, such as a gallery strip or a date picker. |

Once Show-Tell is installed, this common case should require no per-control JavaScript, separate registration or duplicate help text. The attribute names are the prototype's working vocabulary. The public API is still open.

### When one step isn't enough

A longer tutorial owns its sequence. A control can participate in several tutorials without knowing their order. Each step can let the user advance through an explanation or wait for an action in the real application.

For example, **How do I change the album cover?** could start by waiting for the user to select a print, then point out **Set as cover**. If a print is already selected, the second step may be all they need. A separate simulation environment is outside the initial scope.

### From a release note to a tutorial

Under **What's new**, a release note might say **You can now choose any print as your album cover.** Its **Show me how** action opens the same guidance available through the contextual menu. The announcement can age out of view while the answer stays available.

## Working implementation

The [usage guide](README.md) covers the public API and three runnable examples. Folio exercises album navigation in Angular, Looproom uses controls mounted on demand in React, and Stillroom edits a live schedule in SolidJS. All three consume the same packages. The original prototype below remains a record of the design exploration.

## What the prototype demonstrates

Open [example.html](example.html) directly in a browser. Try **What's this?** on the heart, then ask **How do I save a favorite?** and press the lifted heart. Only the second path should change the favorite state. Try **What's new → Show me how** to reach the cover control from a release note.

Use **Style** and **Preview** to compare 13 visual experiments on the same control. Try switching styles while the control is lifted, then explore each through **What's this?**. The experiments explore detachment and presentation most fully. They do not yet implement the complete choreography above or a reusable theme API.

The example demonstrates these interactions on one screen. It generates questions from HTML and uses a direct link from the sample release to a control. For a multi-step walkthrough that crosses screens, try the Angular site.

## Open questions

- What does a theme need to know about the target's size, position and state to adapt its choreography as the interface changes?
- How should a theme handle an interrupted step if the application removes the target before it can return?
- How should an application decide which questions are relevant when people on the same screen have different permissions or selections?
- If every print has a favorite button, how does a tutorial identify the right one?
- How should guidance respond when someone takes a different path or the next control hasn't appeared yet?
- How can a release note take someone to a tutorial on another screen without losing work?
