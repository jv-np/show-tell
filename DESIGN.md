# Show-Tell

Show-Tell is a small toolkit that brings contextual tutorials and a changelog together in one package. People can discover a feature when it ships, learn how to use it while they work, and find the same help again weeks later.

The unit of a tutorial is a question. **Stop as soon as the question is answered.** Sometimes that takes a single highlight. Sometimes it takes a few steps across screens.

## Two ways to ask for help

A friendly, round **?** button opens a menu that starts closed. It offers **What's this?**, a short list of questions relevant to the current screen, and **What's new**.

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

## What the interaction should feel like

The lift is Show-Tell's signature gesture. It should feel like someone picked up a piece of the interface to show it to you. The movement should also teach you where to find it again.

1. **Discover.** In inquiry mode, explainable controls pulse in sequence so people can see what they can ask about before choosing anything.
2. **Preview.** On hover, the control rises a little, tilts toward the pointer and catches the light. A small sparkle hints at the full lift. Keyboard focus gets a similarly distinct preview. Touch users can pick a highlighted control directly.
3. **Lift.** The surrounding page recedes and softens. The control springs toward the viewer in 3D, briefly overshoots, then settles beside its explanation. A glowing outline and a beam of light connect it to the spot it came from.
4. **Return.** Dismissing the explanation sends the control back to its place. Escape offers a quick way out of inquiry or guidance.

Keep the target, its origin and the explanation clear with reduced motion enabled. The timing, colors and lighting in the [interactive example](example.html) illustrate the effect. Applications should be able to adapt the presentation.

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

Once Show-Tell is installed, this common case should require no per-control JavaScript, separate registration or duplicate help text. The attribute names are the prototype's working vocabulary. The public API is still open.

### When one step isn't enough

A longer tutorial owns its sequence. A control can participate in several tutorials without knowing their order. Each step can let the user advance through an explanation or wait for an action in the real application.

For example, **How do I change the album cover?** could start by waiting for the user to select a print, then point out **Set as cover**. If a print is already selected, the second step may be all they need. A separate simulation environment is outside the initial scope.

### From a release note to a tutorial

Under **What's new**, a release note might say **You can now choose any print as your album cover.** Its **Show me how** action opens the same guidance available through the contextual menu. The announcement can age out of view while the answer stays available.

## What the prototype demonstrates

Open [example.html](example.html) directly in a browser. Try **What's this?** on the heart, then ask **How do I save a favorite?** and press the lifted heart. Only the second path should change the favorite state. Try **What's new → Show me how** to reach the cover control from a release note.

The example demonstrates these interactions on one screen. It generates questions from HTML and uses a direct link from the sample release to a control. Multi-step tutorials and cross-screen navigation remain design work.

## Open questions

- How should an application decide which questions are relevant when people on the same screen have different permissions or selections?
- If every print has a favorite button, how does a tutorial identify the right one?
- How should guidance respond when someone takes a different path or the next control hasn't appeared yet?
- How can a release note take someone to a tutorial on another screen without losing work?
