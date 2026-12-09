# Manure lagoon - gameplay UX prompt

> Adapted from `prompts/plan-prompt/manure-02-manure-lagoon.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You run the big liquid store - the lagoon that takes the whole herd's flow and holds it until the fields are ready. It gives you slack most of the year, which is exactly the trap: the one week you ignore it is the week it spills, and a lagoon spill is the biggest fine on the farm. You learn to read the level, pump on schedule, and keep the inspector's file tidy.

## Goals

- Make the lagoon feel large but not infinite: capacity, inflow, level, and a spill forecast.
- Show that its overflow fine is the largest of any storage - a spill is a headline event, not a rounding error.
- Teach the pump-and-haul rhythm and the land needed to take the volume.
- Make construction review a real gate: cross 1,000 animal units and a review is required, with a notice that maps to a filing action.
- Gate spreading with setbacks and the winter ban.
- Keep compliance visible: MMP status, fees, deadlines and the next action.

## Where it appears

- **Guided Farm:** a Lagoon card in the Manure hub with a level gauge and spill forecast; a pump suggestion; an inbox card when the level rises past comfort; a construction-review notice card.
- **Manual:** More Tools index > Manure (manage storage, pump or haul, spread, compost, file reports); Records directory > Barn and Compliance.
- **AI cockpit:** the model's pump, spread and filing decisions with the level and cash consequences.

## Core loop

1. **Notice** the level gauge and the days-to-full estimate.
2. **Choose** pump to a field, haul, or spread at agronomic rates.
3. **Confirm** the field, the rate, the setbacks and the cost.
4. **See** the level drop, the field's nutrients rise and the ledger line.
5. **Watch** the compliance calendar - especially the construction-review threshold.
6. **Repeat** before the forecast turns red.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Register lagoon | Manure hub > Storage | Site | Lagoon record with capacity and condition |
| View level | Lagoon card | - | kg stored, % full, days to full, fine at stake |
| Pump / haul | Lagoon card > Pump | Field, volume | Mass moved; cost posted |
| Spread | Lagoon card > Spread | Field, rate | Gates checked; soil nutrients change |
| Build / turn compost | Manure hub > Compost | Mass | Windrow progressed |
| File construction review | Notice card | Report | Review acknowledged or rejected with reason |
| File MMP / pay fee | Compliance card | Form | Deadline cleared or penalty shown |

## Screens and panels

- **Lagoon card:** a wide level gauge with a red band at the top, capacity, percent full, days to full, the overflow fine figure, and condition.
- **Spill forecast strip:** a small seven-day projection ("at this inflow you spill in 9 days") with the pump action beside it.
- **Spread dialog:** field picker, distance-to-water/well/house pass-fail, winter status, agronomic rate cap, nutrient preview and cost.
- **Construction review card:** "1,000 animal units reached - construction review required", with a "Prepare report" action and the deadline.
- **Compliance card:** MMP required or exempt, filing status, annual fee, next deadline.
- **Empty state:** "No manure storage yet. A lagoon suits a large herd that can pump and has land for the volume."

## Feedback and consequences

- **Before:** spill forecast, pumping cost, field nutrient credit, gate results and the construction-review deadline.
- **After:** the level drops in the gauge, the field nutrient card updates, and the cost posts.
- **Warnings:** level above 80%, spill forecast under a week, winter spreading closed, setback breach, construction review overdue, MMP fee due.
- **Consequence language:** "A lagoon overflow is the largest manure fine in the game" is stated once, plainly, on the card.

## Progression and unlocks

- Unlocks once the herd outgrows a pit or the player buys a second livestock barn.
- Tutorial chain: read the level -> pump once -> spread -> file the first annual report.
- Later: automation for pumping, a second lagoon, and a full nutrient budget across fields.

## Failure and recovery

- "The lagoon overflowed - 6,000 kg spilled and a $180 fine posted." -> "Pump now" and "View the spill report".
- "Construction review is required above 1,000 animal units. The deadline is in 14 days." -> "Prepare report".
- "This field is 22 m from the creek; the minimum is 30 m." -> "Choose another field".
- "Winter spreading is closed." -> "Store until spring".
- "The annual MMP fee is unpaid; a late penalty applies." -> "Pay now".
- Every refusal leaves the lagoon unchanged and names the next valid action.

## Workers and automation

- Pumping and spreading are work orders with a driver and equipment; the crew panel shows them.
- A pump controller can be linked to the lagoon level, with the player setting the trigger band.
- AI mode: the cockpit shows the model's pump timing and field choices against the level forecast.

## Accessibility and comfort

- The level gauge carries a number and a word, never color alone.
- The spill forecast has a text sentence and a table.
- Setback results are a labelled list as well as a map.
- Units are kg, tonnes and gallons-equivalent on hover.
- Reduced motion stops the liquid animation.

## Player mental model and learnability

- **Prerequisites:** the student has run a manure pit or read the haul tutorial, and understands a storage fills from the herd every day.
- **Likely misconception:** a big lagoon is a big safety margin. The card states once that a lagoon overflow is the largest manure fine in the game, beside the level gauge.
- **First success:** read the spill forecast, pump one field, and watch the level and the field nutrient card move together.
- **Teaching order:** the level gauge and forecast, pumping and spreading, the construction-review threshold, then the MMP.
- **Safe practice:** every refusal leaves the lagoon unchanged and names the next valid action.

## Usability risks

- **Waiting for the gauge to look full instead of reading the forecast** - prevention: the seven-day strip says "at this inflow you spill in 9 days" with the pump action beside it; recovery: the spill report explains what happened.
- **Missing the construction-review threshold** - prevention: the notice card appears at 1,000 animal units with a deadline and a "Prepare report" action; recovery: filing late shows the specific rejection.
- **Spreading into the winter ban or a setback** - prevention: gates are listed in the dialog and disable confirm; recovery: "Store until spring" or another field.
- **Treating the forecast as exact** - prevention: the strip is labelled a projection; recovery: the level gauge is the settled number.

## Emotional experience and pacing

- **Before:** confidence from the lagoon's size, tinged with the knowledge it can spill.
- **During:** steady management - watch, pump, spread, keep the file tidy.
- **After:** security when the level is low and the compliance card is calm; honesty when a spill costs real money.
- **Peak and ending:** stopping a forecast spill with one pump is the peak; filing the annual report is the ending.

## Juice and feedback moments

- **Pump confirm** (level 2): the level gauge falls and the field nutrient card rises in the same beat; reduced motion: both numbers update together; sound: pump motor, opt-in.
- **Spill forecast turns red** (level 1): the strip changes to a warning sentence with the pump button, never a flashing alarm; reduced motion: same; sound: none.
- **Construction-review notice** (level 1): the card slides into the inbox with the deadline and the filing action; reduced motion: static card; sound: none.
- **Spill** (level 2): the gauge settles at the spill line and the fine posts; reduced motion: static fine line; sound: none.

## Open questions

- At what level should the pump suggestion first appear, and does an early suggestion train the player to ignore it?
- Is the construction-review threshold understood without an animal-unit primer on the card?
- Does the lagoon's size make a student complacent in the tutorial, and should the tutorial start with a near-spill?

## Acceptance criteria

- [ ] A student can register a lagoon, pump, spread and file without reading JSON or a tool name.
- [ ] The level, days to full and overflow fine are visible before a spill.
- [ ] The construction-review threshold produces a notice with a filing action.
- [ ] Setbacks and the winter gate are shown before every spread.
- [ ] Pumping reconciles the lagoon level with the field nutrients.
- [ ] A spill posts one fine and stays visible in the journal.
- [ ] A refused action changes nothing.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine, inflow and compost shares are engine constants.
- Construction-review thresholds, MMP fees and penalty rules are server-side compliance.
- Setback distances, winter dates and nutrient effects are engine rules.
- A field-scout facility read is not exposed today; the UI shows the barn card until it is.
