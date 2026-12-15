# Open-air staged-grain exposure farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/72-open-air-staged-grain-exposure-farmer.md`. Focus: the Guided Farm experience of grain waiting outdoors between the field and the bin while the weather and the vermin work on it.

## Player fantasy

The field is done and the grain is in the staging pile, and the combine is already moving to the next one. You want to feel the pull of finishing harvest versus the quiet danger of grain sitting in the open: the rain cloud on the horizon, the moisture creeping into the pile, the vermin that find it overnight. The fantasy is a harvest-logistics juggle you can see - every lot on the yard with its cover, its moisture and its clock - and the satisfaction of getting it under roof in time.

## Goals

- **Make staging visible:** every staged lot with its bushels, moisture, hours in the open, cover state and exposure risk on one board.
- **Price the night:** uncovered grain and vermin pressure post a real bushel loss in the Night settlement, itemised, not a warning with no teeth.
- **Make wet grain a clock:** a damp lot entering storage accrues wet-bin spoilage per hour, and the card shows the clock and the drying that stops it.
- **Turn harvest into a queue decision:** haul to the bin first, dry first, or leave it staged - each with a cost the player can compare.
- **Teach the hand-off:** grain is not safe because it is harvested; it is safe when it is dry, covered and binned.

## Where it appears

- **Guided Farm:** the Harvest desk's Staging board (lots on the yard), the Bin intake card, the Night alert in the inbox, and the haul/tarp verbs in the harvest flow.
- **Manual:** the haul, storage and drying tool forms with lot and bin pickers, and the staged-lot detail (moisture, hours, cover flag, vermin flag).
- **AI cockpit:** the job view lists the haul and storage calls, the exposure and wet-bin checks, the bushels posted at Night and any refused call with its reason.

## Core loop

1. **Notice** the staging board after a field is combined: two lots waiting, one damp, rain forecast, and the bin nearly full.
2. **Choose** the order: haul the dry lot now, dry the damp one, or leave both and cache the next field.
3. **Confirm** a haul or drying batch with the bin capacity, the haul hours and the wet-clock consequence previewed.
4. **See** the Night post: bushels in, bushels lost to exposure or spoilage, and the lot's new grade.
5. **Plan** the next field's staging with the bin space that is left.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the staging board | Harvest desk | - | Lot, crop, bu, moisture %, hours staged, cover state, vermin flag, projected loss tonight |
| Haul to a bin | Staging board > Haul | Lot, bin, bu | Capacity check, haul hours, and the lot's wet clock continuing in the bin |
| Dry a lot | Staging board > Dry | Lot, batch | Dryer capacity, fuel, hours, moisture out, and the lot returned ready for storage |
| Move a lot | Staging board > Move | Lot, destination | The lot moves with its moisture and clock; both locations update |
| Read the Night alert | Inbox | - | Per-lot bushels lost, the multiplier that applied (uncovered, vermin, spoilage) and the grade change |
| Sell a lot | Staging board > Sell | Lot, buyer | Grade, dockage by moisture, price and cash |

- **Control specificity:** the Haul dialog is a lot picker (crop, bushels, moisture, hours staged) plus a bin picker (name, free bushels, wet-bin clock) and a bushels number input; the Dry dialog is a batch-size number input bounded by the dryer capacity.
- **Bounds, units, defaults:** bushels default to the whole lot and are bounded by it and by the bin's free capacity, with the clamp reason written at the input; bushels in bu, moisture in %, hours, dollars - all unit-chipped and tabular.
- **Picker over id:** lots and bins are chosen by crop, bushels and free space; no lot id or bin id is typed, and an id shows only in a hover title when two lots share a crop.

## Screens and panels

- **Staging board:** a table of lots - crop, bushels, moisture band, hours in the open, cover icon, vermin icon, and tonight's exposure as an estimate with the multipliers named in words ("uncovered x, vermin x").
- **Night alert:** one line per affected lot - "Lot A: 120 bu staged uncovered lost 2.4 bu to vermin and 1.1 bu to rain exposure. Grade fell from No. 2 to No. 3."
- **Bin intake card:** free capacity in bu, the wet-bin clock for a damp lot, the spoilage rate per hour and the drying option that clears it.
- **Haul preview:** "Hauling 900 bu takes 1.6 hours and fills Bin 2 to 87%. The damp lot will begin its wet-bin clock on arrival."
- **Empty state:** "Nothing is staged. Grain appears here when a haul is waiting or a bin is full."

## Feedback and consequences

- **Before commitment:** the exposure estimate with its multipliers, the wet-bin clock, the bin capacity and the haul hours - each labelled as an estimate until the Night settles.
- **After commitment:** the Night itemisation of bushels lost, the grade change and the lot's new location; the journal links back to the lot.
- **Warnings:** rain forecast while a lot is staged, a lot staged past a day, vermin sighted near the yard, and a damp lot approaching the bin.
- **Never hide:** that the loss is nightly and compounds, that a staged lot's grade can fall, and that the unload/cover state is what the multipliers depend on.
- **In-dialog receipt:** a haul or drying batch closes on a receipt in the dialog - lot, bin, bushels moved, bin fill after, haul hours, wet clock started or cleared - with "Haul another lot" before Done.
- **The deal is visible before commitment:** the haul preview shows bushels, bin fill after, haul hours and the wet clock that starts on arrival in one block above Confirm, so the bin choice is made with its consequences in view.

## Progression and unlocks

- **New player:** one field, one bin; the first staged lot teaches the haul-first habit with a small rain night.
- **Mid game:** damp lots, drying batches, multiple bins and the staging board's queue.
- **Later:** the bin-capacity crunch at peak harvest, the sale decision on a downgraded lot, and the season summary of shrink against haul cost.

## Failure and recovery

- "Bin 2 is full. Haul needs 900 bu and 240 bu remain." -> Move or sell a lot, or dry and pack elsewhere.
- "The dryer is busy until Day 2. This lot will stay staged unless you haul it."
- "This lot cannot be covered yet - cover state is not tracked for staged lots in this build." -> The board says so honestly and points to hauling as the protective action.
- "The lot was downgraded at sale for moisture." -> The sale preview showed the dockage; the receipt reconciles it.
- Every refusal stays in the journal with the numbers and the enabling action.

## Workers and automation

- Hauling is a work order with truck or grain cart, operator and hours; the queue shows a haul waiting on a full bin or a busy truck.
- Automation can prioritise hauling staged lots before a coming rain, and each auto-haul appears in the queue with its bin and cost.

## Accessibility and comfort

- Keyboard path: staging board -> lot row -> haul -> confirm, focus restored.
- Cover and vermin states are icon plus word, never colour alone; moisture bands are labelled.
- Units are consistent: bu, %, hours and dollars; tabular figures in the table.
- Reduced motion: the Night loss numbers snap; the board does not reorder animatedly.
- "Wet-bin spoilage", "shrink" and "staged" are explained once in plain language.
- Keyboard: staging board -> lot row -> Haul -> bin picker -> bushels stepper -> Review -> Confirm, with Escape closing the dialog and focus returning to the same lot row; the board's table is navigable with arrow keys.
- 360 px: the staging table collapses to stacked lot cards (crop and bushels; moisture, hours, cover and vermin; tonight's estimate) with no horizontal overflow, and the row actions are 44 px targets.
- Cover and vermin icons each carry a visible word, and the row's accessible name includes crop, bushels and moisture; axe is clean with the haul dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows harvested grain can spoil and that bins are limited.
- **Likely misconception:** "Grain is safe once it is out of the field." The correction: staged grain is exposed to rain and vermin and damp grain spoils in the bin - the board shows the hours and the clocks.
- **First success:** hauling a staged lot before the rain and seeing zero loss on the Night post.
- **Teaching order:** stage -> hours -> exposure -> Night loss -> wet clock -> drying -> bin space.
- **Safe practice:** practice mode with a small lot and a light rain night; the loss is bounded and the sale shows the grade.

## Usability risks

- **The staged lot is forgotten behind a busy field** - prevention: a persistent board with hours and a rain warning; recovery: the Night alert names the lot and the loss.
- **The multiplier icons are mistaken for a forecast** - prevention: label the exposure an estimate and name the multipliers in words; recovery: the Night alert shows the settled loss.
- **Trust mismatch: the alert says covered but the loss still applies** - prevention: the cover state is read from persisted lot state and shown with its source; where cover is not tracked, say so and never show a faux "covered" badge; recovery: the season summary reconciles the posted losses.
- **A damp lot is binned and forgotten** - prevention: the wet-bin clock is on the intake card and the bin card with the drying option; recovery: the spoilage itemisation at Night.
- **A full bin is disabled with no reason** - prevention: bins without space stay listed, disabled, with "240 bu free - this lot needs 900" under them, and the dialog offers the dryer and the sale as enabled paths; recovery: the journal records the refusal with the free space.
- **Tonight's exposure estimate is read as the loss** - prevention: the row labels it an estimate and names the multipliers in words; recovery: the Night alert posts the settled bushels and grade change.
- **A missing cover flag is read as covered** - prevention: where cover is not tracked the row says "cover not tracked" and never shows a covered badge; recovery: hauling is offered as the protective action and the season summary reconciles the posted losses.

## Emotional experience and pacing

- **Before:** harvest momentum and a nagging worry about the pile on the yard.
- **During:** brisk, practical triage - which lot first, which bin, dry or haul.
- **After:** the calm of a covered harvest, or an honest, itemised sting when the weather won.
- **Peak and ending:** the peak is beating the rain with a clean haul; the ending is the sale receipt that closes the season's shrink. Remove panic sirens and hidden decay.

## Juice and feedback moments

- **Haul completes before the rain** (level 2): the staging row empties into the bin card and the rain marker rolls across the board; reduced motion: rows snap; sound: a short truck rumble, opt-in.
- **Night loss posts** (level 2): the bushel count on the lot row drops to the settled value with the reason tag appearing; reduced motion: final number; sound: one muted low tone, opt-in.
- **Lot leaves the yard** (level 1): the row fades from the board with its final grade stamp; reduced motion: instant removal; sound: none.

## Open questions

- Is the staging board better as a table or as a yard map with piles?
- How many hours staged before players start to feel it - should the clock be louder?
- Should cover be a tarp action, a shed, or both, once the engine tracks it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The staging board shows cover state, moisture and hours for every staged lot before the Night pass.
- [ ] Exposure is labelled an estimate that names its multipliers, and the Night post itemises the settled bushels and grade change.
- [ ] A damp lot's wet-bin clock is visible on intake and in the bin, with the drying action that clears it.
- [ ] The Night shrink is posted once per lot and the lot is regraded, not merely described.
- [ ] Where cover state is not tracked by the engine, the board says so and offers hauling as the protective action instead of a faux cover badge.
- [ ] A sale of a downgraded lot shows the grade, dockage and price in one receipt.
- [ ] No raw tool name, JSON or lot id appears on the staging board; lots and bins are pickers showing crop, bushels and free space.
- [ ] Bushels are bounded by the lot and the bin with the clamp reason at the input, and every number is unit-labelled.
- [ ] The haul preview shows bin fill after, haul hours and the wet clock before Confirm, and the receipt repeats them afterwards.
- [ ] Tonight's exposure is labelled an estimate with its multipliers; the Night post is separate and settled; an untracked cover is never shown as covered.
- [ ] At 360 px the board has no horizontal overflow, row actions are 44 px, and axe is clean with the haul dialog open.
- [ ] A test names the behaviour: an uncovered staged lot posts an itemised Night loss once, the lot is regraded, and a damp lot starts its wet-bin clock on intake.

## Core dependencies (out of scope)

- The uncovered and vermin multipliers, the wet-bin spoilage rate per hour and the Night shrink formula are engine calibration; the UI displays them.
- Staged-lot cover state and a covering tool do not exist yet; the UX can show them only after the engine persists them.
- Night settlement and lot regrading are engine authority.
- Where the multipliers are not applied at runtime, the UI must show an honest estimate that says which factors the engine actually priced.
