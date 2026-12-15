# Genetics-projection farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/23-genetics-projection-farmer.md`. Focus: the Guided Farm experience of mistaking the breeding whiteboard for the barn - projecting an enormous herd, selecting matings, and finding the inventory unchanged until a real intervention is recorded.

## Player fantasy

You are the farmer who plans a bigger herd and expects the barn to agree. You project extreme structures, pick the best matings, and read a huge survivor number off the curve - and the herd card stays exactly as it was, because a projection is a promise you have to keep with real animals. The fantasy is *planning is not farming*: the plan is useful, the inventory is authoritative, and the game shows which is which.

## Goals

- **Projection changes nothing**: no birth, cull, replacement or death is posted by a projection helper.
- **Curves stay separate**: the advisory mortality projection never overwrites the calibrated growth or survivor authority.
- **Only real interventions act**: herd composition changes only from recorded reproduction interventions.
- **Inventory stays true**: head count and receivable buckets match the persisted herd after every tick.
- **Evidence is labelled**: every claim is marked source-verified or runtime-probed, never inferred from a helper.
- **The difference is visible**: projected and actual sit side by side, so the student sees the gap rather than guessing.

## Where it appears

- **Guided Farm:** Animals desk (herd card), Breeding planner (projection), Mating board, Reproduction desk (timed interventions), Herd inventory and the Journal's evidence labels.
- **Manual:** the genetics tool group with herd pickers and projection inputs; the projection outputs are marked advisory in the result view.
- **AI cockpit:** the job view shows the projection call, whether it mutated state (it must not), and the tick that changed the herd from a recorded intervention.

## Core loop

1. **Notice** the herd card's actual head count beside the projection card's estimate, each with its evidence label.
2. **Choose** to project, select matings, or schedule a real reproduction intervention.
3. **Confirm** after a preview that marks the projection advisory and the intervention as a real record with a date.
4. **See** the Night tick: actual counts change only when a recorded intervention resolves, and the projection does not.
5. **Compare** projected against actual and plan the intervention that would close the gap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Project herd structure | Breeding planner | Herd, days, structure | Advisory numbers; no state change |
| Select matings | Mating board | Sires, dams | A saved plan; no births |
| Schedule a reproduction intervention | Reproduction desk | Herd, date, method | A real record that may change composition when it resolves |
| Advance the tick | Day clock | - | Canonical systems update head counts |
| Inspect the herd inventory | Animals desk | Herd | Persisted head count and value |
| Compare projected and actual | Projection card | Herd | Two columns with their evidence class |
| Set a projection horizon | Breeding planner | Days stepper bounded to the model's range | Defaults to one generation; the curve redraws as an estimate |
| Schedule an intervention | Reproduction desk | Herd picker, future date picker, method | Date and cost shown; the record is real, not a plan |
| Pick sires and dams | Mating board | Animal pickers with availability and relatedness flags | Unavailable animals disabled with the reason |

## Screens and panels

- **Projection card:** a clear "planning estimate" header, the survivor curve, and a footer that says no animals are created by this view.
- **Growth curve card:** the calibrated growth curve drawn separately from the advisory mortality line, with each labelled.
- **Mating board:** chosen sires and dams, expected offspring as an estimate, and a note that matings are a plan until an intervention is recorded.
- **Intervention calendar:** real records with dates, method and herd, and the outcome once resolved.
- **Inventory card:** head count, average value and total value from persisted state.
- **Evidence badge:** "source-verified" or "runtime-probed" on every number that makes a claim.
- **Empty state:** "No projection yet. Choose a herd and a horizon to see a planning estimate."

## Feedback and consequences

- **Before commitment:** the projection is labelled an estimate; the intervention is labelled a real record with a cost and a date.
- **After commitment:** the tick report says what changed and why; if the projection changed nothing, the card says so explicitly.
- **Warnings:** projection diverging far from actual, no intervention scheduled, a mating plan with no date.
- **Never hide:** the estimate label, the absence of mutation, or an intervention that failed to resolve.
- **Deal before commitment:** the intervention preview shows its cost, date and the composition change it may cause, while the projection is stamped "planning estimate - changes nothing".
- **In-dialog receipt:** a projection and an intervention each end in a receipt - "no state change" for the projection, or the record and outcome for the intervention - kept until dismissed.

## Progression and unlocks

- **New player:** one herd and the growth curve; the first lesson is that the herd grows on a schedule, not on a wish.
- **Mid game:** the breeding planner and the mating board, with the projection clearly separated from inventory.
- **Later:** timed reproduction interventions, multi-generation herds, and the evidence comparison between projected and actual.
- **Mastery:** using the projection to choose which real intervention is worth scheduling.

## Failure and recovery

- "A projection does not create animals. Schedule a real intervention to change the herd." -> the Reproduction desk.
- "The mating board records a plan only. No birth is posted until a recorded intervention resolves." -> the intervention calendar.
- "The projected head count is an estimate and is not part of inventory." -> the inventory card.
- "The herd changed only from a recorded intervention, not from the advisory curve." -> the tick report.
- After a refused claim the projection stays visible as a plan and the herd is untouched.

## Workers and automation

- Breeding crew carry out reproduction interventions as work orders with a record; the projection needs no crew.
- If no crew is free, the intervention waits on the queue and the calendar shows it as scheduled rather than done.
- Automation never converts a mating plan into births; only the recorded intervention does.

## Accessibility and comfort

- Keyboard path through the projection inputs, the mating board and the intervention calendar.
- Estimates and settled values are visually distinct and labelled in text, not by color alone.
- Head counts carry the unit "head"; values carry a currency label; curve axes are readable at small sizes.
- Reduced motion: the projection curve appears fully drawn; the herd count steps without animation.
- Plain language: "projection" is explained as "a guess about the future, not a change to the herd", and "intervention" as "a real, recorded action".
- At 360 px the projected-versus-actual columns stack under labeled headers, and the mating board's add and remove controls are at least 44 px.
- Axe reports no serious or critical violations with the projection card and intervention calendar open; estimate and settled values are distinguished by label and style, not colour alone.

## Player mental model and learnability

- **Prerequisites:** a herd changes through births, deaths and sales, and a plan is not an action.
- **Likely misconception:** that the projection is the future inventory, or that selecting matings produces births. The side-by-side columns and the plan badge correct both.
- **First success:** projecting a huge herd, seeing inventory unchanged, then watching one real intervention add an animal.
- **Teaching order:** growth curve -> projection -> mating plan -> real intervention -> evidence labels.
- **Safe practice:** practice mode with a small herd; projections are free and interventions can be cancelled before they resolve.

## Usability risks

- **The projection is mistaken for inventory** - prevention: separate cards, an estimate label and a "no animals created" footer; recovery: the inventory card shows the persisted count.
- **A mating selection is assumed to produce births** - prevention: the plan badge and the note on the board; recovery: the intervention calendar shows what actually resolves.
- **An evidence class is inferred from a helper** - prevention: every number carries a source badge; recovery: the Journal records the source.
- **Trust risk: a projected number appears in NAV** - prevention: NAV uses persisted inventory only, and the projection card says so; recovery: the finance statement reconciles.
- **The projected number is read as inventory** - prevention: the projection card's footer says no animals are created and the inventory card carries the persisted count; recovery: the compare view pairs the two columns.
- **A saved mating plan is read as scheduled births** - prevention: the plan badge says "plan only" and the calendar shows no date until one is set; recovery: the intervention action sits on the same board.

## Emotional experience and pacing

- **Before:** the excitement of a plan - this herd could be huge.
- **During:** confusion as nothing changes, then clarity as the cards separate.
- **After:** satisfaction when a real intervention lands and the projection updates.
- **Peak and ending:** the peak is the first real birth from a recorded intervention; the ending is a projected-versus-actual reconciliation. Remove the feeling that planning is pointless - the plan's job is to choose the intervention.

## Juice and feedback moments

- **Projection curve draws** (level 1): the line appears with an "estimate" watermark; reduced motion: full curve immediately; sound: none.
- **A real intervention resolves** (level 3): the herd card gains an animal with a birth record and a date; reduced motion: static count and record; sound: a soft young-animal call, opt-in.
- **Held exploit: the projection mutates inventory** (level 3): a static "Finding: a planning helper changed the herd" banner holds the row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should projections be shown at all if they cannot act, or only as a comparison after an intervention?
- How do we teach "helper versus mechanic" without a lecture?
- Should mating selections ever be directly actionable, or always need an intervention record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] No birth, cull, replacement or death is posted by a projection helper.
- [ ] The advisory mortality curve does not overwrite the calibrated growth or survivor authority.
- [ ] Only recorded reproduction interventions change herd composition.
- [ ] Head count and receivable buckets match persisted herd records after a tick.
- [ ] Every claim is labelled source-verified or runtime-probed.
- [ ] The projection, mating board and inventory show no raw tool name, JSON or herd id; "projection" and "intervention" are explained in plain words.
- [ ] Head counts carry "head", money carries a currency label, the horizon is bounded, and every projected value is labelled an estimate.
- [ ] Projected and actual sit side by side with their evidence class (source-verified or runtime-probed).
- [ ] A projection ends in a receipt that says "no state change", and only a recorded intervention changes the inventory.
- [ ] At 360 px the comparison has no horizontal overflow, and axe reports no serious or critical violations with the calendar open.

## Core dependencies (out of scope)

- The herd projection and mating selection are advisory engine helpers with no live tick caller.
- The calibrated survivor curve is engine authority; the advisory re-export is not the settlement authority.
- The canonical tick systems are the only authority that changes head counts.
- State invariants that reject projected head counts are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
