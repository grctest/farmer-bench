# Post-harvest DON and sample grade - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`. Focus: the Guided Farm experience of carrying field Fusarium risk into the bin, watching warm wet holding build a mycotoxin index, and facing sample grade at every outlet.

## Player fantasy

The crop looked fine standing up, and now the bin has opinions. You want to feel the slow-burn tension of grain in storage: a warm humid week, a wet-holding clock, an index climbing toward the sample-grade line, and a sale ticket that docks you at every elevator. The counterfactual - a cool, dry bin - should be visible enough to teach the lesson.

## Goals

- **Read the lot**: moisture, temperature, wet-holding hours and field DON risk before a sale decision.
- **Carry field risk**: head-blight timing from the growing season persists onto the harvested lot, so the player sees the field's mark.
- **See the index compose**: moisture, temperature and hours combine into a bounded mycotoxin index from actual bin state.
- **Respect the grade gate**: crossing the threshold forces sample grade at every outlet, regardless of the label a player or buyer tries to apply.
- **Settle the dockage once**: the sample discount reaches cash exactly once across outlets.
- **Compare the counterfactual**: a cool, dry bin shows what the lot could have been worth.
- **Learn the window**: the recap connects a warm wet holding week to a grade outcome.

## Where it appears

- **Guided Farm:** the grain store desk with a lot card, the mycotoxin index meter, the sample-grade banner, the bin climate controls and the sale ticket.
- **Manual:** lot, bin and sale forms with lot and outlet pickers; the index and grade in the lot view - brief.
- **AI cockpit:** the lot view with the index inputs, the grade decision, the outlet comparison and the settled dockage - brief.

## Core loop

1. **Notice** the lot's index and the wet-holding clock.
2. **Choose** to cool or dry the bin, sell now, or hold for a better price.
3. **Confirm** the sale with the grade, the dockage estimate and the outlet comparison.
4. **See** the ticket and the journal line tying holding conditions to the grade.
5. **Plan** the next bin: cool and dry before the warm spell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the lot | Grain desk > Lot | - | Moisture, temperature, wet hours, field DON, index |
| Cool the bin | Bin card > Climate | Fan, target temperature | Lowers temperature; previews the index trend |
| Dry the lot | Bin card > Dry | Target moisture | Lowers moisture; fuel and heat risk shown |
| Sell | Lot card > Sell | Outlet | Ticket with grade and dockage |
| Compare outlets | Sale flow > Compare | Lot | Side-by-side grades and net prices |
| Review history | Lot history | - | Index over time and the conditions behind it |

- **Control specificity:** the Cool dialog is a fan select (each fan labelled with its airflow) plus a target-temperature number input with a stepper; the Dry dialog is a target-moisture number input bounded between the lot's safe-storage line and its current moisture; the sale is an outlet picker, never a typed buyer id.
- **Bounds, units, defaults:** the cool target defaults to the ambient-adjusted safe band, not the current temperature; moisture is entered in %, temperature in °C, both whole or one-decimal per the engine's step, with the fan's cost updating live.
- **Picker over id:** outlets list name, distance and today's capacity for sample grain, and the lot picker shows crop, bushels and grade word so neither is an opaque id.

## Screens and panels

- **Lot card:** moisture, temperature, wet-holding hours, field DON risk as a band, and the index as a meter with the sample-grade threshold marked.
- **Index meter:** a bounded bar with the threshold line, the current value and the three inputs listed beneath ("24% moisture, 27 C, 96 wet hours").
- **Sample-grade banner:** "Sample grade: this lot is docked at every outlet until the index falls or the grain is blended." with the reason.
- **Bin climate card:** fan and dryer controls with the temperature and moisture trend previewed.
- **Holding weather:** the week's temperature and humidity band with uncertainty beside the bin controls, and how it feeds the index.
- **Sale ticket:** outlet, grade, test weight, dockage, net price and the index at sale.
- **Outlet comparison:** a small table of outlets with the same grade and different net prices - no outlet escapes the gate.
- **Empty state:** "No grain in the bin. Harvest fills the lot; the index appears with stored grain."

## Feedback and consequences

- **Before commitment:** the grade, the dockage estimate, the outlet comparison and the index trend.
- **After commitment:** the ticket, the cash post and the journal line.
- **Warnings:** warm wet holding, index near the threshold, a readout that disagrees with the bin sensor, and a price that does not match the grade shown.
- **Never hide:** the index inputs, the sample-grade consequence, or the fact that a dockage is a loss.
- **In-dialog receipt:** the sale closes on a receipt inside the dialog - outlet, grade at sale, test weight, dockage, net price - with the index value at sale stamped on it and a "Sell another outlet" action before Done.
- **The deal is visible before commitment:** the sale preview lines up grade, dockage estimate and net for the chosen outlet beside the best alternative outlet, so the dock is seen before the click.

## Progression and unlocks

- **New player:** one lot and the index meter.
- **Mid game:** bin cooling, the outlet comparison and the sample-grade banner.
- **Later:** blending or drying strategies and a multi-year recap of holding losses.

## Failure and recovery

- "This lot is sample grade at every outlet. Cool and dry it, or sell at the docked price." -> the sale flow shows both.
- "The bin sensor is unavailable; the readout shows the last known temperature." -> honest unavailable state.
- "The dryer would push this lot into heat damage." -> the dialog shows the trade-off.
- "That outlet has no capacity for sample grain today." -> lists others.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Fan and dryer runs are work orders with power or fuel costs; the queue shows what runs tonight.
- Automation can hold a bin below a temperature, but a sale of a sample-grade lot is always confirmed with the dockage shown.

## Accessibility and comfort

- The index meter also reads as a number and a text band.
- Grade is a word plus a chip, never colour alone.
- Moisture, temperature, hours and money use units and tabular figures.
- Reduced motion: the meter snaps to its value.
- Plain language for "DON", "mycotoxin" and "sample grade" with tooltips.
- Keyboard: lot card -> Sell -> outlet picker -> Review -> Confirm, with Escape closing the sale dialog and focus returning to the lot card; the index meter is readable by a screen reader as "index 62 of 100, sample-grade threshold 70".
- 360 px: the index meter, its three input lines and the outlet comparison table fit without horizontal scroll (the table collapses to stacked rows per outlet); outlet rows and buttons are 44 px targets.
- The grade word, the meter band and the sample-grade banner are never colour alone, and their accessible names contain the visible grade word; axe is clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** wet warm grain can grow mould; mould can produce toxins; buyers discount suspect grain.
- **Likely misconception:** "The field was fine, so the bin is fine." Field risk is only one input - warm wet holding can push a clean lot over the line, and the meter shows all three inputs.
- **First success:** cooling a bin and watching the index trend flatten.
- **Teaching order:** lot -> index inputs -> threshold -> sample grade -> outlet comparison -> counterfactual.
- **Safe practice:** practice mode with a small lot and a forgiving threshold.

## Usability risks

- **The index is read as a lab test** - prevention: label it an estimate from bin conditions, not a measurement; recovery: the grade at sale is the settled consequence.
- **The sample grade is blamed on the buyer** - prevention: the banner names the index and the threshold; recovery: the lot history shows the holding week.
- **A readout disagrees with the bin sensor** - prevention: show the source and timestamp of each number; recovery: an unavailable state when the sensor is missing.
- **Trust risk:** a spot price that ignores the grade profile while the ticket shows the profile-aware grade - prevention: the comparison uses the same grade for every outlet and flags a mismatch; recovery: the ticket reconciles.
- **An outlet is disabled with an invisible reason** - prevention: an outlet without sample-grain capacity stays in the list, disabled, with "no sample-grain capacity today" under it; recovery: the refusal is journaled and the list offers the outlets that took it.
- **The index meter looks like a lab measurement** - prevention: the number is labelled an estimate from bin conditions with its three inputs and the time of the last sensor read beneath it; recovery: the settled grade at sale is the consequence the player sees.
- **Wet-holding hours stop updating and look like zero** - prevention: a stale readout shows its age ("as of 06:00 yesterday") and an unavailable chip when the sensor is down; recovery: the lot history shows the last good read and the gap.

## Emotional experience and pacing

- **Before:** wary confidence about a good harvest.
- **During:** slow dread as the wet-holding hours climb, then agency while cooling the bin.
- **After:** either relief at a saved grade or an honest lesson at the dock.
- **Peak and ending:** the peak is the sample-grade banner; the ending is the sale ticket. Remove the feeling that the number is arbitrary.

## Juice and feedback moments

- **Index crosses the watch band** (level 2): the meter shifts to amber with the input that moved; reduced motion: static band; sound: one low note, opt-in.
- **Bin cools** (level 2): the temperature number settles and the index trend flattens; reduced motion: final numbers; sound: a soft fan, opt-in.
- **Sale settles** (level 3): the ticket posts line by line and the net lands; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should the player be able to blend a sample lot with a clean one, and at what cost?
- How precise should the index be - a band, or a number with a confidence?
- Should the outlet comparison expose buyer-specific tolerances, or keep the gate uniform?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows moisture, temperature, wet-holding hours, field DON risk and the index.
- [ ] Crossing the threshold forces sample grade at every outlet, regardless of a caller label.
- [ ] The sale ticket shows the dockage and reaches cash once.
- [ ] A cool, dry bin counterfactual is visible in the history or comparison.
- [ ] Hardcoded or stale readouts are labelled with their source and time, or shown as unavailable.
- [ ] No raw tool name, JSON or outlet id appears on the sale surface; the outlet is a picker showing name, distance and capacity.
- [ ] The target moisture and temperature are bounded, unit-labelled and defaulted; the fan cost updates as they change.
- [ ] The sale preview shows grade, dockage and net beside the best alternative before Confirm, and the receipt repeats them with the index at sale.
- [ ] The index is labelled an estimate everywhere it appears with its inputs and read time; a missing sensor read is not shown as zero.
- [ ] At 360 px the meter and outlet comparison do not overflow horizontally, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names the behaviour: a lot over the threshold is sample grade at every outlet and the dockage reaches cash exactly once.

## Core dependencies (out of scope)

- The mycotoxin index, the grade gate and the dockage are engine quality and settlement rules.
- Field Fusarium risk comes from the engine's crop and pest model; the UI carries it onto the lot.
- Outlet prices and grades are engine market data; the UI compares them without recomputing.
