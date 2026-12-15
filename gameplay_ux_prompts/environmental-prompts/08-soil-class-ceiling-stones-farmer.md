# Soil-class ceiling stones farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/08-soil-class-ceiling-stones-farmer.md`. Focus: the Guided Farm experience of reading a field's inherent soil ceiling - class yield cap, wet compaction, stone damage and stale lime - and planning within it.

## Player fantasy

You inherit ground and you learn its character: this field will never grow the crop the river bottom will, no matter how much you spend on it. You want the soil report to say that plainly - a class, a ceiling, a compaction meter, a stone risk and a lime age - so you can put the expensive crop where it can pay, keep heavy machines off wet ground, and lime before the response goes stale. Good management is not beating the ceiling; it is knowing it and farming right up to it.

## Goals

- **Know the class:** each field's soil class and the yield ceiling it implies, in plain language.
- **Apply the ceiling:** the crop plan's expected yield reflects the class cap, not a hopeful number.
- **Protect the structure:** working wet ground raises compaction, and the player sees the yield drag before the pass.
- **Prepare for stones:** stone risk is shown per field, and harvest shows the bruise dockage it caused.
- **Keep lime current:** lime age and stale status are visible, with the pH response and the work order to fix it.
- **Judge the season:** the recap separates the ceiling from the management effects, so the student knows what they can change.

## Where it appears

- **Guided Farm:** the Field desk with a Soil quality tab - a class card with ceiling, a compaction meter, a stone risk row, a lime card with age and status; the Crop plan preview showing ceiling-adjusted yield; the Harvest grade card; and the season recap's soil panel.
- **Manual:** the soil report and lime work-order forms, with field pickers, class, compaction, stone risk and lime status.
- **AI cockpit:** the soil and harvest calls the model made, the class and grade values returned, and any rejected call with its code.

## Core loop

1. **Notice** the soil card: class, ceiling, compaction, stone risk, lime age.
2. **Choose** the crop, the work window, or a lime application.
3. **Confirm** the plan or the pass with the ceiling-adjusted yield and the compaction or dockage risk in view.
4. **See** the harvest grade, the dockage and the lime response post.
5. **Plan** next season's crop placement from the recap's ceiling-versus-management split.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the soil report | Field desk > Soil quality | Field | Class, ceiling, compaction, stones, lime status |
| Plan a crop | Crop plan | Field, crop | Expected yield shown against the class ceiling |
| Work the field | Work order | Field, machine, day | Compaction uplift if the ground is wet |
| Lime | Lime work order | Field, product, rate | pH response while the lime is fresh |
| Harvest | Harvest order | Field, machine | Grade, test weight, dockage, stones |
| Review the soil panel | Season recap | - | Ceiling effect vs management effect on yield |

- **Lime order controls:** field is a named label; product is a picker; rate is a bounded number in tons/ac with a default from the agronomist's recommendation and a unit chip; the work window is a date picker, and the preview shows cost, the pH response while fresh and how many seasons it should hold.

## Screens and panels

- **Class card:** the class name, a ceiling band ("yield ceiling 86% of potential"), and one sentence on what the class means; the ceiling is a band, never a single false-precise number.
- **Compaction meter:** a gauge with a wet-ground warning, the last pass that raised it, and the yield drag attached.
- **Stone risk row:** a risk word (low, moderate, high), the fields it applies to, and the harvest dockage it caused last time.
- **Lime card:** lime age in seasons, a fresh or stale chip, the pH response arrow, and a "lime now" verb when stale.
- **Crop plan table:** field, crop, expected yield, ceiling-adjusted yield, and the gap explained in one line.
- **Harvest grade card:** grade, test weight band, dockage percent and the stones line.
- **Empty state:** "No soil report yet. Request one from the Field desk." with the action inline.

## Feedback and consequences

- **Before commitment:** the crop plan preview shows the ceiling-adjusted yield; the work-order preview warns when the ground is wet and names the expected compaction uplift.
- **After commitment:** a journal line such as "Lime on Mill Field: pH response restored. Compaction +2 from a wet pass on Riverbend." and the soil card updating.
- **Warnings:** working a field above the wet threshold, lime stale, stone risk high in a root crop - each with the field and the consequence.
- **Never hide:** that the ceiling is inherent, that dockage came from stones, or that the lime response has stopped.

- **In-dialog receipt:** the lime receipt shows product, rate, cost, pH before -> expected after with an "estimate" tag, and the seasons the response should hold; the wet-pass warning receipt names the compaction it added and the yield drag attached.

## Progression and unlocks

- **New player:** one field, the class card and a simple crop choice.
- **Mid game:** compaction and lime appear after the first wet pass and the first stale season.
- **Later:** the harvest grade breakdown and the recap's ceiling-versus-management split unlock once two soil classes are farmed.

## Failure and recovery

- "This field is too wet for a heavy pass: compaction would rise." -> the order offers a lighter machine or the next dry day.
- "Lime is already fresh on this field." -> the card shows the age and refuses with the reason.
- "Stone damage stopped the harvest pass." -> the card shows the damaged machine and the dockage estimate.
- "Test weight band is unavailable for this crop." -> the grade card shows the grade and says the band is not published.

## Workers and automation

- Lime, tillage and harvest passes are work orders: the crew panel shows the machine, the operator and the phase.
- The queue flags an order that would work wet ground, and the player can reschedule it without losing the booking.

## Accessibility and comfort

- Keyboard path: Field desk -> Soil quality -> class card -> lime or crop plan -> confirm.
- Class, compaction and lime status use text and icon as well as colour; the ceiling band is labelled in percent.
- Dockage uses percent with one decimal; test weight names its unit; lime age is in seasons, not days.
- Reduced motion: the compaction gauge snaps to its value; the harvest grade card has no confetti.
- Plain copy: "compaction" is explained as "the soil pressed tight so roots and water struggle", and "stale lime" as "lime too old to keep raising pH".

- At 360 px the ceiling band, dockage and lime age read one per line with their units, and the crop plan table becomes stacked field cards with no horizontal overflow; lime buttons are 44 px targets.
- Axe clean with the lime order open; the ceiling band's accessible name is "yield ceiling 86 percent of potential", and the stale chip says "lime stale" in text as well as colour.

## Player mental model and learnability

- **Prerequisites:** the student knows soils differ in quality and that machines can press soil.
- **Likely misconception:** that more inputs erase a poor soil class. The class card shows the ceiling and the recap splits the ceiling effect from the management effect, so the difference is visible.
- **First success:** placing a demanding crop on the high-class field and seeing the ceiling-adjusted yield hold up.
- **Teaching order:** class -> ceiling -> compaction -> stones -> lime -> harvest grade -> recap.
- **Safe practice:** Practice mode; a lime application is previewed, and a wet pass can be rescheduled before it runs.

## Usability risks

- **The ceiling is blamed on management** - prevention: the recap separates the two effects with labels; recovery: the soil report shows the class and its history.
- **Compaction is invisible until yield drops** - prevention: the meter rises on the pass and the warning precedes it; recovery: the field history names the wet pass.
- **Lime is applied too late** - prevention: the stale chip and the pH arrow; recovery: the response returns after a fresh application.
- **Trust risk:** a grade or dockage figure can look arbitrary - prevention: the harvest card itemizes stones, moisture and test weight with the engine's labels.

- **A missing test-weight band read as zero** - prevention: "test weight band not published for this crop" sits beside the grade; recovery: the harvest card shows what was recorded.
- **A disabled lime button with no reason** - prevention: when lime is fresh the verb is replaced by "lime fresh - next useful in 2 seasons"; recovery: the card keeps the age and pH arrow visible.

## Emotional experience and pacing

- **Before:** respect for the ground - this field has limits.
- **During:** judgement while choosing the crop and the work window.
- **After:** satisfaction when a plan matches the class, or a fair frustration when the wet pass cost yield.
- **Peak and ending:** the peak is the harvest grade card showing a clean sample from a well-matched plan; the ending is the recap's split. Remove the feeling that soil quality is random: every effect is named.

## Juice and feedback moments

- **Lime response returns** (level 2): the pH arrow turns upward and the lime chip flips to fresh; reduced motion: final arrow and chip; sound: a soft spreader pass, opt-in.
- **Compaction rises** (level 2): the meter climbs to its settled value and the wet-pass badge appears; reduced motion: final meter; sound: one low thud, opt-in.
- **Harvest grade posts** (level 3): the grade stamp lands and the dockage line counts down from test weight to net; reduced motion: final stamp; sound: a short grain pour, opt-in.

## Open questions

- Should the class ceiling be shown as a percent, a band, or a comparison with the best field on the farm?
- Does the stone risk belong on the soil card or on the machine before a harvest pass?
- How many seasons of lime history should the player see?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's class and implied yield ceiling are visible before a crop is planned.
- [ ] The crop plan's expected yield reflects the class ceiling.
- [ ] A wet pass visibly raises compaction and the drag is attributed.
- [ ] Stone dockage appears in the harvest grade card and the journal.
- [ ] Stale lime is tracked with its age and effect, and a lime order restores the response.
- [ ] Any class, grade or band value the engine does not publish shows an honest unavailable state.

- [ ] No raw tool name, JSON or field id appears on the soil card, crop plan or grade card; fields and machines are named.
- [ ] The ceiling is a labelled band in percent, dockage a percent with one decimal, and lime age in seasons.
- [ ] The lime order shows product, rate, cost and the expected pH response before Confirm, and ends in a receipt.
- [ ] A wet pass warns before the work order and the compaction drag is attributed after it.
- [ ] A test names the behaviour: a stale-lime field loses its pH response, a fresh application restores it, and the recap splits ceiling from management.

## Core dependencies (out of scope)

- Soil class yield multipliers, compaction uplift, stone damage and dockage, and lime stale status are engine systems; the UI displays them.
- Harvest grade, test weight and dockage settlement remain engine authority.
- Crop yield settlement remains engine authority.
