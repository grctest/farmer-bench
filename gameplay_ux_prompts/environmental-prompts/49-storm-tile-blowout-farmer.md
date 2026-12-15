# Storm tile blowout farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/49-storm-tile-blowout-farmer.md`. Focus: the Guided Farm morning after a storm - reading drainage capacity, discovering a blown tile, and repairing before the next rain.

## Player fantasy

The storm passed and the field has a wet patch that was not there yesterday. You walk the ditch, read the water, and decide: the tiles held, or one blew out and the next rain will pool on your crop. You want to see the capacity you lost, order the repair with a real quote, and get it back before the sky fills again.

## Goals

- **See the drainage state:** tile condition, effective capacity in mm/day, and sediment status at a glance.
- **Respect the storm signal:** blowout risk rises with storm intensity and is shown as an uncertain band, not a promise.
- **Make the blowout real:** a blowout visibly reduces capacity and is attributed to the storm that caused it.
- **Repair deliberately:** a quote, a downtime and the capacity restored, with the receipt reconciling the cost.
- **Trust the night loop:** blowouts are evaluated each night, so the morning card is not a surprise and not a manual check the player must remember.
- **See the sediment consequence:** waterway erosion is settled and shown as its own line.
- **Learn the economics:** the season summary compares repairing early with repairing late.

## Where it appears

- **Guided Farm:** the Drainage card on the field, the storm alert, the blowout event card, the repair dialog, the waterway card and the season summary. The blowout card and the repair dialog carry the depth.
- **Manual:** the field status and infrastructure forms; capacity, cost and downtime are fields with units.
- **AI cockpit:** the nightly blowout event, the repair order and the capacity and sediment deltas.

## Core loop

1. **Notice** the storm alert and the drainage card: capacity, condition and the fields in the storm's path.
2. **Choose** a field to inspect when the morning journal shows a blowout.
3. **Confirm** a repair after a preview of cost, downtime, capacity restored and the next rain.
4. **See** the receipt post and the capacity bar recover, with the waterway line still honest about sediment.
5. **Plan** the next storm: repair priority, waterway attention, and which fields can wait.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect drainage | Field card | Field | Capacity, tile condition and sediment |
| Read storm risk | Storm alert | Field | Blowout risk band with its uncertainty |
| Assess a blowout | Blowout card | Event | Capacity lost, cause and the affected area |
| Order a repair | Repair dialog | Field, crew | Work order with quote, downtime and restore |
| Read the waterway | Waterway card | Field | Sediment loss and what it affects |
| Review the night log | Journal | Night | Blowout checks and repairs from the night |
| Compare the season | Season recap | - | Early, late and skipped repairs |
| Queue a repair | Repair dialog > Queue | Field picker (name, acres, capacity), crew picker (available only) | A work order whose quote stays an estimate until it posts |

- Repair dialog controls: the field is a picker showing name, acres and current capacity - never a field id - and the blown-out field is preselected; the crew picker groups available, busy and off-shift with a reason under each; the quote and downtime are read-only fields with their currency and day units.

## Screens and panels

- **Drainage card:** effective capacity in mm/day, a before/after figure after a blowout, tile condition and a link to the waterway card.
- **Storm alert:** the storm name, its path over the fields and a blowout risk band per field, labeled as an estimate.
- **Blowout card:** the field, the storm, capacity before and after, the wet area and the repair action.
- **Repair dialog:** quote, downtime, capacity restored, the crew, and a line stating that the repair addresses the tiles and not the waterway.
- **Waterway card:** sediment loss with its unit, the fields it drains, and what it does to yield or water quality.
- **Night log:** each blowout check with its result, so the morning card has a traceable cause.
- **Empty state:** "No blowouts this season. Drainage capacity is holding - the storm alert is the risk to watch."

## Feedback and consequences

- **Before commitment:** the risk band, the capacity lost, the repair quote and the downtime, each labeled as estimate or settled.
- **After commitment:** the repair receipt, the capacity change and the waterway line; a journal entry naming field, storm and capacity.
- **Warnings:** a storm approaching a field with low capacity, a repair that cannot start while the soil is saturated, a waterway sediment threshold.
- **Never hide:** that the blowout probability is a band, that a tile repair does not restore the waterway, or that a quote is an estimate until it posts.
- **In-dialog receipt:** a queued repair ends on a receipt stage inside the dialog - field, storm, capacity before -> after, the settled quote and downtime - with "Do another field" and "Done"; it does not close into a toast.
- **Deal visible before commitment:** the review step shows capacity now, capacity restored, the quote tagged estimate until settled, the downtime and the next-rain estimate in one block before Queue.

## Progression and unlocks

- **New player:** one field, one storm and one repair; the capacity bar tells the story.
- **Mid game:** several fields, a saturated repair delay and a waterway that needs attention.
- **Later:** a season of storm sequences and a recap that prices early repair against late.

## Failure and recovery

- "The repair cannot start while the field is saturated. The next dry window is shown as an estimate." -> Queue the repair.
- "This repair was already charged. The receipt is in the journal." -> Show the receipt; never charge twice.
- "A tile repair restores capacity but not the waterway." -> Say it plainly and link to the waterway card.
- "The engine has no capacity reading for this field." -> Show "Capacity unavailable" with the reason, never a guessed number.

## Workers and automation

- A repair is a work order: the crew, the equipment and the downtime are shown, and the queue says what it waits on.
- The nightly check runs without the player: the morning card is the result, with a link to the night log.
- A repair crew cannot silently take an operator who is committed to harvest.

## Accessibility and comfort

- Keyboard path: field card -> blowout card -> repair dialog -> confirm, with focus restored to the field.
- Capacity and sediment carry units and tabular figures; wet areas are text and pattern, not color alone.
- The map has a list equivalent of affected fields and the waterway.
- Reduced motion: the capacity bar snaps to its new value with a short highlight.
- Plain copy: "tile", "blowout", "capacity" and "sediment" are explained on first use.
- At 360 px the repair dialog stacks its deal block above a sticky footer with no horizontal overflow, and every control is at least 44 px tall.
- Axe reports no serious or critical violations with the repair dialog open; each control's accessible name matches its visible label ("Crew", "Queue repair"), and the capacity change is announced in words, not only as a bar.

## Player mental model and learnability

- **Prerequisites:** Drainage carries water away, and buried tiles can break when a storm pushes water through them.
- **Likely misconception:** "Buried tiles cannot be damaged," or "a repair fixes the whole water problem." The repair dialog separates tile capacity from waterway sediment so the second assumption breaks honestly.
- **First success:** repairing one blowout and watching the capacity bar return before the next rain.
- **Teaching order:** capacity -> storm risk -> blowout -> repair -> sediment.
- **Safe practice:** a practice storm on one field with a cheap repair; the quote is previewed and cancelable.

## Usability risks

- **The repair is charged twice** - prevention: the receipt is shown and the dialog disables the action; recovery: the journal receipt is the source of truth.
- **A repaired field is assumed fully healed** - prevention: the waterway line stays visible after the tile repair; recovery: the waterway card explains what remains.
- **The blowout probability is read as certainty** - prevention: band styling and an estimate tag; recovery: the storm alert explains the drivers.
- **A night event is missed** - prevention: the morning journal groups it with a badge; recovery: the night log shows every check.
- **The repair quote is read as final** - prevention: it carries an estimate tag until the receipt reconciles it; recovery: the receipt shows the settled charge and any difference.
- **Queue is disabled with no visible reason** - prevention: a saturated field says "soil saturated - next dry window day 12" on the card; recovery: the queue option and the waterway link stay available.

## Emotional experience and pacing

- **Before:** post-storm worry and a wet patch that does not belong.
- **During:** inspection - reading capacity, comparing the quote, watching the rain estimate.
- **After:** resolve when the repair posts, or a deliberate choice to wait.
- **Peak and ending:** the peak is the capacity bar recovering before the next storm; the ending is the season drainage ledger. Remove confusion about where the water went.

## Juice and feedback moments

- **The storm hits** (level 2): the alert pulses once and the field card shows the wet area; reduced motion: static alert; sound: a rain bed, opt-in.
- **A blowout is discovered** (level 2): the blowout card slides into the journal with the capacity drop counting down; reduced motion: final number; sound: one water rush, opt-in.
- **A repair completes** (level 3): the capacity bar fills to the settled value and the receipt posts; reduced motion: final bar; sound: one solid completion, opt-in.

## Open questions

- Should blowout probability be visible at all, or only the storm band that drives it?
- How do we teach sediment loss without making the waterway feel like a second crop?
- Should the player be offered an automatic repair rule, and what would it wait on?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Drainage capacity is shown before and after a blowout.
- [ ] Storm blowout risk is shown as a labeled estimate, not a certainty.
- [ ] A repair previews cost, downtime and capacity restored, and posts once.
- [ ] The waterway sediment line stays visible after a tile repair.
- [ ] A nightly blowout appears in the morning journal with its cause.
- [ ] No raw field id, tool name or JSON appears in the blowout card or repair dialog; fields are named with acres and capacity.
- [ ] The repair dialog shows capacity now and restored, the quote's estimate status, downtime and the next rain before Queue.
- [ ] Every number on the drainage card carries a unit (mm/day, days, currency) and an unavailable state instead of a guess.
- [ ] The repair ends in an in-dialog receipt that reconciles the quote, and the same repair cannot be queued twice.
- [ ] A test names the saturated-repair block and asserts its visible reason.

## Core dependencies (out of scope)

- Blowout probability, capacity, repair settlement and sediment loss are engine-owned; the UI displays them.
- Nightly agronomy wiring decides when a blowout is evaluated; the UI shows the result and never triggers a hidden check.
- Waterway restoration is not part of a tile repair; the UI states this rather than implying it.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
