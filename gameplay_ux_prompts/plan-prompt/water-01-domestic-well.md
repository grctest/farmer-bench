# Domestic well - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-01-domestic-well.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your farm's old well is dependable but small: you want to feel its steady flow, its power bill and its limits, and to make the right call between leaning on it and leaning on the river - then tuck it in safely before winter.

## Goals

- Make the well a visible character on the farm: flow, annual limit, reliability, energy tariff and condition.
- Teach that the well is capped per day and per year, and that drought cuts its output.
- Connect every irrigation to real consequences: water applied, energy paid, yield protected, right consumed.
- Make the `WELL-<field>` right legible: which field it serves, when it expires and how much is left.
- Make cold-season duties impossible to forget: winterise before day 280 and handle a burst pipe inside its repair window.
- Keep the well's setbacks (well, house, surface water) visible when placing or irrigating.

## Where it appears

- **Guided Farm:** a `Water` card on the farmstead map, a Well detail screen, a water chip on every field card, suggestion cards ("Drought is cutting your well - move this field to the river right"), journal entries and inbox receipts.
- **Manual:** `More Tools` -> `Water` for `buy_water_right`, `irrigate_field`, `schedule_irrigation`, `inspect_pivot`, `winterise_irrigation`, `repair_burst_pipe` and `manage_water_ops`; schema-driven forms with entity pickers for the well, right and field.
- **AI cockpit:** a `Water` job view listing each water call, the source chosen, litres, kWh, cents, any rejection reason and the resulting state delta.

## Core loop

1. **Notice** the well card: daily capacity used, annual limit remaining, drought chip, winterisation countdown and any burst alert.
2. **Choose** a field and an action: irrigate now, buy or renew the right, winterise, or repair a burst.
3. **Confirm** in the action dialog with a preview: mm requested, litres, kWh, energy cost, crop stage weight, annual limit after, daily capacity after and the drought cut applied.
4. **See** the result: the field water gauge rises, cash falls, a journal line lists the settled numbers and the inbox gets a receipt.
5. **Plan** the next move - the suggestion engine offers the cheaper source, or the winterisation chore as its deadline nears.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy or renew well right | Well card > Rights, or Shop > Water | Field, acres, annual limit (ML), years | Creates or renews the `WELL-<field>` right; posts cash once |
| Irrigate field | Field card or Well card | Field, mm (or stage-suggested amount), source | Applies water, consumes right litres, posts energy cost |
| Schedule irrigation | More Tools > Water, or planner | Field, day, amount, source | Queues a work order in the plan queue |
| Inspect pivot | Field card > Equipment | Field | Reveals uniformity percentage and clog risk |
| Winterise irrigation | Water card (autumn) | Fields or lines to drain | Marks the system winterised for the season |
| Repair burst pipe | Burst banner or Well card | Line, crew | Charges the repair cost and restores irrigation |
| Manage water ops | More Tools > Water | Field, outlet block/unblock | Changes how the field drains |
| View water status | Water card | - | Limits, remaining volume, expiry, drought cut and next enabling action |

- **Control specificity:** the irrigation dialog's amount is a slider bounded by today's deliverable millimetres (min 1, max deliverable, step 1, unit beside the value), defaulted to the stage-suggested amount; the source is a two-card choice (Well / River) with cents and reliability on each face, never a free-text source id.
- **Bounds and defaults on renewal:** the right's `Renew` opens a bounded form - acres capped at the field size, annual limit in ML with this year's remaining shown, years a whole-number stepper with the price per year beside it.

## Screens and panels

- **Well header:** name, `150 LPM max flow`, `25 ML/yr limit`, `92% reliability`, `12¢/kWh`, condition, and a status pill (`Running`, `Drought-limited`, `Winterised`, `Burst`).
- **Capacity card:** daily capacity used / total with minutes left today, annual limit used / remaining, each as a bar with the number and unit beside it.
- **Drought banner:** severity, the well's cut, and one plain sentence ("Dry spell: the well is delivering about 82% of normal today").
- **Right card:** `WELL-2`, the field, acres covered, expiry year, remaining ML, and a `Renew` action when expiry is near.
- **Irrigation dialog:** field picker, source selector (well vs river with cost and reliability shown side by side), amount slider with a stage-weight badge, and the full preview block.
- **Winterisation panel:** deadline `Day 280`, days remaining, per-field status (`not started`, `done`) and a `Winterise all` action with cost and crew.
- **Burst banner:** the line affected, days left in the repair window, the repair cost and `Repair now`.
- **Setback map:** well, house, surface water and field outlines with the minimum distances, and a warning when an application rate exceeds a setback limit.
- **Empty state:** "No well yet. A domestic well is a small, steady water source - rights are sold in the Shop."

## Feedback and consequences

- **Before commitment:** mm, litres, kWh, cents, stage weight, annual limit after, daily capacity after, drought cut and the expected yield protection.
- **After commitment:** journal line ("Irrigated Field 3: 12 mm, 48,562 L, 87 kWh, 1,044¢"), inbox receipt, updated water gauge and cash delta, and the right card's remaining ML.
- **Warnings:** annual limit nearly used, well capacity nearly used, drought cut active, winterisation due in 14 days, burst active, soil saturated, below wilting point, setback breach with the efficiency penalty explained.
- **Never hide:** the energy tariff difference between well and river, or the reason an irrigation is blocked.
- **In-dialog receipt:** the irrigation dialog ends on a receipt stage - millimetres, litres, kWh, cents and annual limit after, with the same numbers the previews promised and a `Irrigate again` or `Done` action; the receipt stays until dismissed.
- **Deal visible before commitment:** the confirm button repeats the one-line deal (`12 mm - 48,562 L - 87 kWh - 1,044¢ - well limit 12.4 ML left after`) so the cost and the remaining right are read together before the press.

## Progression and unlocks

- **New player:** the "Water your first field" tutorial on the starter field with a starter well right.
- **Mid game:** a drought week introduces source comparison; the winterisation tutorial appears before the first autumn; the first burst-pipe event is scripted in year one and random afterwards.
- **Later:** variable irrigation zones, multiple rights, the irrigation controller automation, and mastery badges ("No field lost to a dry well", "Winterised before Day 280").

## Failure and recovery

- `No water right for this field.` -> `Buy a well right`.
- `This right covers 40 acres - the field is 55.` -> `Increase acres` or `Pick another field`.
- `The annual limit is used up.` -> `Wait for the new year` or `Use the river right`.
- `The well cannot deliver that much today.` -> shows the deliverable mm and `Apply 8 mm instead`.
- `A burst pipe is active on this line.` -> `Repair burst pipe`.
- `The soil is saturated - more water would run off.` -> `Check drainage` or `Wait a day`.
- `The soil is below wilting point; a large pass will not soak in.` -> `Apply a smaller pass`.
- Every rejection stays in the journal with its plain-language reason and next action, and changes no cash, water or right volume.

## Workers and automation

- Irrigation and winterisation appear as work orders in the plan queue; the crew panel shows assigned crew, hours and who is skipped when nobody is free.
- An owned irrigation controller appears on the well card with condition, power state and last run; it can start and stop passes but never hides the manual action.
- AI mode: the cockpit shows which source the model picked, why, and the resulting litres and cents.

## Accessibility and comfort

- Full keyboard path from map -> Water card -> well -> dialog -> confirm, with a visible focus ring and a focus trap in dialogs.
- Drought, burst and winterisation states use icon plus text, never colour alone.
- Units on every number, with tabular figures for litres, kWh and cents.
- A data-table alternative for the capacity and right bars.
- Reduced motion: no animated water level; values update instantly.
- Plain-language copy; technical units (LPM, ML, kWh) are explained in tooltips.
- At 360 px the irrigation dialog, capacity card and right card stack into one column with no horizontal scroll; the amount slider and Confirm keep 44 px targets.
- Axe reports no serious or critical violations with the irrigation dialog and the burst banner open; the slider's accessible name includes its unit ("Amount in millimetres") and the source cards' names match their visible labels ("Well - 12¢/kWh", "River - 11¢/kWh").

## Player mental model and learnability

- **Prerequisites:** the student knows a field needs water and that a water right lets it irrigate.
- **Likely misconception:** the well is unlimited and drought-proof. The capacity card shows daily and annual limits, and the drought banner explains the cut in plain words.
- **First success:** irrigate the starter field and see millimetres, litres, kWh and cents settle into the journal line.
- **Teaching order:** irrigate with a right, read the limits, compare with the river, winterise, repair a burst.
- **Safe practice:** the starter field tutorial uses a starter well right and a fixed low amount, so the first pass cannot strand the farm.

## Usability risks

- **Running past the annual limit** - prevention: the annual bar plus a "nearly used" warning; recovery: switch to the river right or wait for the new year.
- **Requesting more millimetres than the well can deliver today** - prevention: the dialog shows deliverable mm; recovery: "Apply 8 mm instead".
- **Forgetting winterisation** - prevention: a countdown for weeks plus a plan-queue chore; recovery: a burst with its repair window.
- **Misreading which field a right serves** - prevention: the right card shows `WELL-2`, field, acres, expiry and remaining ML together; recovery: renew or resize in place.
- **A source card greyed out with no visible reason** - prevention: a disabled Well or River card keeps its name and states the reason on its face ("Well - annual limit used up", "River - below cutoff today"); recovery: the dialog offers the other source or `Wait`, and the blocked reason also lands in the journal.
- **A missing capacity reading drawn as zero** - prevention: when today's well delivery is not measured, the capacity card says "Delivery not measured" instead of drawing an empty bar, and the dialog refuses to suggest an amount; recovery: check the well status or apply a conservative fixed amount.

## Emotional experience and pacing

- **Before:** steady confidence in an old, dependable well.
- **During:** careful arithmetic - mm, kWh, cents.
- **After:** satisfaction from a protected crop; honesty at a hard limit.
- **Peak and ending:** the first drought week where moving a field to the river saves the crop is the peak; the winterisation confirmation is the ending. Remove bill shock.

## Juice and feedback moments

- **Irrigation settles** (level 2): the water gauge rises, the journal line ticks its numbers, and cash falls; reduced motion: instant values; sound: water, opt-in.
- **Drought banner** (level 1): the amber banner shows the well's percentage of normal; reduced motion: same; sound: none.
- **Winterisation done** (level 2): the well pill flips to Winterised with a check; reduced motion: instant; sound: none.
- **Burst repaired** (level 2): the burst banner clears and irrigation returns; reduced motion: instant; sound: wrench, opt-in.

## Open questions

- Is 12¢/kWh versus the river's 11¢ enough for students to feel the source trade?
- Does the day-280 winterisation deadline land inside a normal play session?
- Are setbacks clearer as a hard block or as the explained efficiency penalty?

## Acceptance criteria

- [ ] A student can irrigate a field from the well without reading JSON or a tool name.
- [ ] Every irrigation shows mm, litres, kWh and cents before it is confirmed.
- [ ] The drought cut and its effect on today's deliverable water are visible.
- [ ] A right's acres, expiry and remaining volume are visible and renewable in place.
- [ ] The winterisation deadline is visible for weeks and completing it is confirmed.
- [ ] A burst pipe blocks irrigation, shows the repair window and can be repaired.
- [ ] A blocked irrigation explains one specific reason and offers a next action.
- [ ] The result appears in the journal/inbox and can be inspected from the well screen.
- [ ] A rejected action changes no water, cash or right volume.
- [ ] No raw tool name, JSON or right id appears on a player surface; `WELL-2` lives on the right card as a label and its id only in a hover title.
- [ ] The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted to the stage suggestion; a test names that a request above the limit is clamped with a visible explanation.
- [ ] The irrigation dialog ends on a receipt stage with the settled litres, kWh, cents and annual limit after, and the receipt is announced as a live region.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean with the dialog and burst banner open.
- [ ] An unmeasured capacity reading says "Delivery not measured" and is never rendered as an empty bar; a test names that behaviour.

## Core dependencies (out of scope)

- Well flow, drought severity, reliability and energy tariff values come from the water catalog and the weather engine.
- Daily well capacity, stage weights and the drought cut are engine math; the UI only displays them.
- Burst occurrence, repair window and setback distances are engine rules; the UI surfaces them.
- Yield response to water stress is engine calibration; the UI shows direction and a range, not the formula.
