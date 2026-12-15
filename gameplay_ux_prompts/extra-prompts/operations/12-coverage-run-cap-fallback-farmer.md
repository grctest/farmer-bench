# Coverage-run-cap-fallback farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md`. Focus: when the detailed map has to simplify, the player is told which cap did it - and the progress number stays exact.

## Player fantasy

You are reading the farm's field notebook. When a field gets too intricate to sketch, the notebook switches to a clean percentage and writes a note in the margin: "too many runs to draw" or "too many cells". It never blames the pen for what the paper limit did, and it never shows you a scribble.

## Goals

- **Truthful detail state:** every coverage view says "full map", "percent only" or "map unavailable".
- **Named cause:** the note names the cap that forced the simplification - run count or cell count - never the raster resolution.
- **Exact number:** the progress percentage stays the exact engine value regardless of the map.
- **Safe fallback:** the cell-cap path shows an honest unavailable state, not a silent blank.
- **Invariants held:** the map never displays overlapping, unsorted or out-of-range coverage; a failed check is a visible report, not a broken drawing.
- **Learning:** the student learns that a simplified picture is not a wrong number.

## Where it appears

- **Guided Farm:** the Coverage detail drawer on a work-order card - map state, reason chip, percentage and a "What this means" line - plus the field map's legend note.
- **Manual:** the scheduler inspector with run count, cell count, caps and resolution side by side - brief.
- **AI cockpit:** the coverage note in the order state and the invariant result per advance - brief.

## Core loop

1. **Notice** the coverage note on the order card: full, simplified or unavailable.
2. **Choose** the order's detail drawer to see why.
3. **Read** the reason: runs over the cap, cells over the cap, or resolution is not the cause.
4. **See** the percentage and, where available, the map redraw safely.
5. **Plan** around the progress number, not around the picture.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open coverage detail | Order card > Coverage | - | Map state, reason and exact percentage |
| Read the reason chip | Detail drawer | - | "Over 512 runs" or "Over 100,000 cells" |
| Toggle the map layer | Field map legend | - | Map or percentage-only view |
| Inspect counts | Manual > Scheduler inspector | Order | Runs, cells, caps and resolution |
| Report a bad map | Detail drawer > Report | - | Keeps the order id, pass and the invariant result |

- The detail drawer is read-only by design: the only controls are the map-layer toggle, the report action and a link to the inspector, and each states what it will and will not change.

## Screens and panels

- **Coverage note:** "Map simplified - over 512 coverage runs. Progress 62% is exact." or "Map unavailable - over 100,000 cells. Progress 62%."
- **Reason chip:** one of "run cap", "cell cap" or "full detail", with the cap value.
- **Percentage band:** a simple bar with the number, used when the map is simplified.
- **Unavailable placeholder:** a bordered card that says the map cannot be drawn and why, never an empty box.
- **Invariant banner:** "The map couldn't be drawn safely. Progress is unchanged - report this." with the pass number.
- **Manual inspector:** a table of runs, cells, run cap, cell cap and cell resolution for the selected order.

## Feedback and consequences

- **Before commitment:** not applicable to viewing, but the order preview shows the expected detail state when a large order is created.
- **After each advance:** the note updates only when the state changes; the percentage always reflects the settled value.
- **Reason honesty:** the note never says "low resolution" when a cap caused the fallback; resolution changes alone do not trigger it.
- **Never hide:** the exact percentage, the cap that was crossed, or an invariant failure - each has its own state.
- **In-dialog receipt:** this surface is a view, so its receipt is the stable note itself - "Map simplified - over 512 coverage runs. Progress 62% is exact." stays on the order card after the drawer closes, and the report action answers with its own confirmation ("Reported - order #31, pass 4").
- **Deal visible before commitment:** when a large order is created, the dialog preview names the expected detail state ("this order will likely show percent only") so the fallback is anticipated, not a surprise later.

## Progression and unlocks

- **New player:** the percentage and a simple "map shown" state.
- **First large order:** the simplified note and its "What this means" line.
- **Mid game:** the reason chip and the detail drawer.
- **Later:** the scheduler inspector for students who want to see the caps.

## Failure and recovery

- "The detailed map is simplified for this order: it has more than 512 coverage runs. Your 62% is exact." -> the percentage band replaces the map.
- "The detailed map is unavailable: this order covers more than 100,000 cells." -> the placeholder explains and the percentage remains.
- "The map failed its safety check. Your progress is unchanged - report this." -> the report keeps the order id and pass.
- "Coverage detail couldn't be read." -> "not available" rather than a zero or a blank.
- These states never block the order; work continues from the percentage.

## Workers and automation

Coverage comes from the crew's worked cells, so the detail drawer names the crew and machine that produced the current mask. A night pass that advances coverage updates the note the same way, and the morning receipt carries the detail state so the player is not surprised by a simplified map.

## Accessibility and comfort

- Detail state is text plus icon; the map is never the only source of progress.
- The percentage has a text alternative with units ("62% worked").
- The reason chip is readable in grayscale and announced as "simplified because of the run cap".
- The inspector table is keyboard-navigable with headers.
- Reduced motion: the map swaps to the fallback instantly; no redraw animation.
- Sound is opt-in: none for fallback; a soft alert only on an invariant report.
- Keyboard: the order card's coverage note is reachable, Enter opens the drawer, Tab reaches the reason chip, layer toggle and report, Escape closes the drawer and returns focus to the card.
- At 360 px the reason chip and percentage band wrap under the note text, the inspector table scrolls within its own container (never the page), and every control meets the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows a map is a picture of worked area and a percentage is a number.
- **Likely misconception:** "The map got coarser, so my progress changed." The note repeats that the percentage is exact and names the cap.
- **First success:** reading a simplified note and matching the percentage to the order card.
- **Teaching order:** percentage -> map -> simplified note -> reason chip -> unavailable state -> report.
- **Safe practice:** Practice mode; large orders can be inspected without risk to real progress.

## Usability risks

- **The fallback is blamed on resolution** - prevention: the reason chip names the run or cell cap; recovery: the inspector shows resolution unchanged beside the cap.
- **The cell cap returns a silent blank** - prevention: the unavailable placeholder is mandatory; recovery: the percentage and a report action remain.
- **A corrupt mask is drawn** - prevention: invariants gate rendering; recovery: the invariant banner replaces the map and keeps the pass number.
- **Trust risk - the percentage disagrees with the map** - prevention: the percentage is the engine value and the map is labeled a view; recovery: "Report a mismatch" keeps both.
- **A missing percentage reads as zero** - prevention: the unavailable state says "Progress not available", never 0%, and the placeholder explains the cap; recovery: the manual inspector shows the raw counts.
- **The detail toggle looks like it changes the number** - prevention: toggling the layer only swaps map for percentage band at the same value, and the note says so; recovery: the value is identical in both views by construction.

## Emotional experience and pacing

- **Before:** curiosity about a big field.
- **During:** reassurance as the note explains the simplification in one line.
- **After:** trust in the number even without the picture.
- **Peak and ending:** the peak is the map returning when an order shrinks; the ending is a clean detail state. Remove the suspicion that the game is hiding progress.

## Juice and feedback moments

- **Fallback note appears** (level 1): the reason chip stamps onto the coverage card; reduced motion: static chip; sound: none.
- **Map returns to full detail** (level 2): the percentage band crossfades into the map at the same number; reduced motion: instant swap; sound: a soft reveal, opt-in.
- **Invariant report resolved** (level 2): the banner clears after the report; reduced motion: instant clear; sound: a quiet confirmation, opt-in.

## Open questions

- Should the run and cell caps ever be visible to students, or only the reason in plain words?
- Is a percentage band enough, or should the fallback show a coarse zone-level map?
- Who receives an invariant report - the student, the teacher, or the operator?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Crossing the run cap produces a note that names the run cap and keeps the exact percentage.
- [ ] Crossing the cell cap produces an honest unavailable state, never a silent blank.
- [ ] The fallback note is resolution-independent - changing cell size alone does not trigger it.
- [ ] Coverage invariants hold after each commit, and a failure is visible and reportable.
- [ ] No raw tool name, cap constant name or JSON appears on a player surface; caps read in plain words ("over 512 coverage runs") with the raw counts only in the inspector.
- [ ] The percentage is unit-labelled ("62% worked") and identical whether the map, the band or the unavailable placeholder is shown.
- [ ] The reason chip distinguishes run cap, cell cap and full detail, and never blames resolution.
- [ ] A test names the fallback honesty: crossing the cell cap renders the unavailable placeholder, not an empty box, and the percentage remains visible.

## Core dependencies (out of scope)

- The engine owns coverage encoding, the run and cell caps and the fallback note; the UI displays them.
- Rasterization and cell addressing are engine authority; the map renders what the engine produces.
- Invariant checking is engine/scheduler behavior; the UI can only report its result.
