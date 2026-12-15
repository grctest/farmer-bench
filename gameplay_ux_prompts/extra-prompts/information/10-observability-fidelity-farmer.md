# Observability-fidelity farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/10-observability-fidelity-farmer.md`. Focus: the Guided Farm and cockpit experience of changing how much detail is shown and being certain that the change touched only the view - never the farm, the tool results or the money.

## Player fantasy

You are the kind of farmer who likes the long version of the story: the full readings, the annotated map, the numbers behind the number. Or maybe you want the short version on a busy morning. Either way, you want to know that turning the detail up or down changes what you see, not what is true - the fields, the cash and the work orders must be exactly the same.

## Goals

- **Choose your lens:** a fidelity control lets the player pick a detail level for the view.
- **Know what changes:** a short note says "this changes what you see, not what is true".
- **Verify nothing else moved:** after a change, the farm summary, tool results and cash are identical.
- **Catch a leak:** if a detail level ever changes a tool payload, an alert or a settled value, the game flags it instead of hiding it.
- **Keep it reversible:** the player can return to the default view at any time.
- **Stay quiet about it:** this is a comfort setting, not a minigame.

## Where it appears

- **Guided Farm:** the Settings drawer's "View detail" control, the "what changed" summary card and the farm summary strip used for comparison.
- **Manual:** the fidelity select on the run form - brief.
- **AI cockpit:** the fidelity level applied to each run, with the prompt view and the tool payloads side by side - brief.

## Core loop

1. **Notice** the View detail control in Settings, with the current level named.
2. **Read** the one-line explanation: view only, farm unchanged.
3. **Change** the level and see the map, cards and journal re-render.
4. **Compare** the farm summary strip before and after.
5. **Confirm** that cash, fields and work orders are identical.
6. **Keep or revert** the setting.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Set detail level | Settings | Level | Re-renders the view at the chosen fidelity |
| Compare farm summary | Summary strip | Before/after | Shows the unchanged fields, cash and orders |
| Open a tool result | Any card | Call id | Shows the payload exactly as the engine returned it |
| Check an alert | Alert list | Alert | Shows whether the alert came from canonical state |
| Revert to default | Settings | - | Restores the standard view |
| Report a mismatch | Mismatch banner | Level, field | Files the leak for review |

- **Control specificity:** the fidelity control is a radio group of three named stops with the current stop named in text, not a slider; "Report a mismatch" is a field select drawn from the summary strip's differing rows plus an optional note.
- **Bounds, units, defaults:** the default stop is Standard and one action away, the mismatch values are read-only with their units, and the report fills in the level and day itself instead of asking the player for them.
- **Picker over id:** the tool payload viewer opens from a card and is labelled with the tool's farmer name and the day, and the mismatch field is picked from the strip's rows, so no call id is typed.

## Screens and panels

- **View detail control:** a three-stop selector (Concise, Standard, Detailed) with the current stop named in text.
- **What changed card:** a short list of the view elements that moved ("map labels now show units") and a bold "farm state unchanged".
- **Farm summary strip:** fields, cash, work orders and animals as a fixed row used for before/after comparison.
- **Tool payload viewer:** the raw result for any card, labelled with the tool and the day, identical at every level.
- **Mismatch banner:** "This view shows a different value from the farm record" with the field and a report button.
- **Empty state:** "No comparison yet. Change the detail level to see what does - and does not - move."

## Feedback and consequences

- **Before commitment:** the selector states which elements will gain or lose detail.
- **After commitment:** the summary strip stays pinned so the player can see that nothing in the farm changed.
- **Warnings:** "This detail level hides the confidence band; the underlying value is unchanged."
- **Never hide:** that fidelity is a view setting, or any mismatch between the view and the farm record.
- **In-dialog receipt:** reporting a mismatch returns a receipt - field, both values, level and day, a receipt id - in the journal, and the banner changes to "reported" without blocking the view.
- **The deal is visible before commitment:** the selector states which elements gain or lose detail at each stop and the summary strip stays pinned beside it, so the "view only" promise is shown before the change.

## Progression and unlocks

- **New player:** the selector is hidden; the default view is explained once.
- **Early:** Concise and Standard unlock, with the comparison strip available.
- **Mid:** Detailed adds the payload viewer for curious players.
- **Later:** the mismatch banner and report path exist for everyone, always.

## Failure and recovery

- "This detail level is not available on this screen." -> the selector greys the stop and names where it works.
- "The view could not be rendered at this level." -> falls back to Standard and says so.
- "This value differs from the farm record." -> the mismatch banner shows both values and offers a report.
- "Your report was recorded." -> a receipt in the journal; the view stays usable.
- No failed change touches the farm or the cash.

## Workers and automation

- Crew are unaffected by the view level; their work orders read the same at every fidelity.
- An automation's card may show more or less detail, but its decision and its payload do not change.
- The cockpit's fidelity label is attached to the run, so a reviewer can see which view the model saw.

## Accessibility and comfort

- The selector is a radio group with text labels, not a slider alone.
- Detailed mode never removes the plain-language summary; it adds to it.
- Contrast holds at every level; the mismatch banner uses an icon plus words.
- Reduced motion: switching levels cross-fades only when allowed; otherwise it snaps.
- The summary strip is a table with headers so screen readers can compare rows.
- "Fidelity" is explained once as "how much detail the view shows".
- Keyboard path: Settings -> View detail radio group (arrow keys) -> summary strip -> Revert; the payload viewer closes with Escape back to its card.
- At 360 px the selector, what-changed card and summary strip stack in one column with no horizontal overflow; the radio stops and Report are 44 px targets; axe reports no serious or critical violations with the payload viewer open.

## Player mental model and learnability

- **Prerequisites:** the student knows a display setting should not change the game.
- **Likely misconception:** "More detail gives me an advantage." The card says the opposite: the farm and the tool results are identical.
- **First success:** switching to Concise and seeing the summary strip stay exactly the same.
- **Teaching order:** what the control does -> what changes -> what does not -> how to check -> how to revert.
- **Safe practice:** Practice mode where the player can toggle levels freely; nothing is charged or changed.

## Usability risks

- **The player assumes a detail level changes outcomes** - prevention: the "view only" note and the summary strip; recovery: the comparison shows identical state.
- **A hidden confidence band is mistaken for a missing value** - prevention: a note says the value is unchanged and where to see it; recovery: switch to Detailed.
- **A real leak is dismissed as a display quirk** - prevention: the mismatch banner is prominent and names the field; recovery: one report files it with the level and the value.
- **Trust risk: the model's view is mistaken for the player's view** - prevention: the cockpit labels the run's fidelity separately; recovery: the run detail shows both.
- **A hidden field is read as a missing value** - prevention: the note says "hidden at this level - value unchanged" with where to see it; recovery: switch to Detailed.
- **The payload viewer becomes a dialog trap on mobile** - prevention: Escape and a visible Close return to the card, and at 360 px the viewer is a bottom sheet; recovery: focus returns to the card that opened it.

## Emotional experience and pacing

- **Before:** mild curiosity about a settings knob.
- **During:** the quiet satisfaction of a change that is exactly as big as promised.
- **After:** confidence - the farm feels stable under the glass.
- **Peak and ending:** the peak is a before/after strip that proves nothing moved; the ending is a setting the player forgets about because it is trustworthy. Remove the worry that changing the view could change the farm.

## Juice and feedback moments

- **Level changed** (level 1): the view settles with a small cross-fade; reduced motion: instant; sound: none.
- **Summary confirmed identical** (level 1): the strip's "unchanged" row ticks once; reduced motion: static tick; sound: none.
- **Mismatch reported** (level 2): the banner stamps "reported" with a receipt id; reduced motion: static stamp; sound: none.

## Open questions

- Should players ever control fidelity, or is it an operator-only setting?
- Does a "what changed" card help, or is it noise for a comfort setting?
- How should a mismatch be reported without alarming the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Changing the detail level never changes cash, fields, work orders or tool results.
- [ ] The "what changed" card lists view changes only.
- [ ] A mismatch between view and farm record is surfaced, not hidden.
- [ ] The player can revert to the default view in one action.
- [ ] No call id, tool name or raw JSON appears on the settings surface; the payload viewer opens from a card and is labelled in farmer words.
- [ ] The selector is a labelled radio group with the current stop in text and the default one action away.
- [ ] A hidden value at a lower level is announced as hidden and unchanged, with the path to see it at Detailed.
- [ ] A mismatch report carries the field, both unit-labelled values, the level and the day in its receipt.
- [ ] At 360 px the selector and summary strip have no horizontal overflow, targets are 44 px, and axe is clean with the payload viewer open.

## Core dependencies (out of scope)

- Fidelity transformation is engine-owned and applies to the prompt view; the UI reflects the level it is given and never applies its own perturbation.
- Canonical state, tool payloads and settlement are engine-owned; the UI compares and displays them but does not recompute them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
