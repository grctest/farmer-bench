# Drought well-capacity irrigation-supply farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md`. Focus: the Guided Farm experience of a valid water right that still cannot deliver, because the drought has drained the well.

## Player fantasy

You hold the right on paper, the field is at flowering, and the pump is running at the worst moment of the year. You want to feel the difference between "I am allowed water" and "the well can actually give it" - to stand at the water desk, see capacity shrinking with the drought, weigh pumping energy against a stage-weighted crop need, and decide where the litres go. The fantasy is being a careful water manager in a hard year, not a farmer who discovers the cap at the end of the season.

## Goals

- **Make the drought visible as a supply curve:** well capacity discounted by severity, pumping energy per megalitre, and the annual limit left - three different numbers that students will otherwise merge into one.
- **Turn every irrigation order into a weighable decision:** litres needed against litres available, which field, which crop stage, and what it costs in energy.
- **Refuse honestly and usefully:** a pass over capacity is refused with the shortfall and a concrete enabling action - a smaller depth, another source, or a field with a bigger well.
- **Carry the refusal into yield:** a field left dry in drought shows the stress and the yield consequence, attributed rather than averaged away.
- **Show the right as a ledger the player can read:** priority year, seniority, curtailment risk and remaining volume, without pretending the well can be argued upward.

## Where it appears

- **Guided Farm:** the Water desk's Water card (right, limit used and left, well capacity in mm and LPM, drought severity band, pumping energy), the Field card's water budget row, the Irrigation pass wizard, and the inbox notice when a pass is clamped or refused.
- **Manual:** the water tool group and schema forms for irrigating, scheduling, acquiring a right and reading the water budget, with field and right pickers.
- **AI cockpit:** the job view lists each water call with the requested litres, the capacity check, the clamped or refused result, the energy charged and the remaining limit.

## Core loop

1. **Notice** the Water card in a drought: the severity band is up, capacity is down, and a field is showing water stress.
2. **Choose** the field and depth, then watch the wizard compute the litres against discounted capacity.
3. **Confirm** with the estimate: energy cost, remaining annual limit and the expected soil-water gain.
4. **See** the pass settle: the depth applied or clamped, the energy charged, and the field's moisture updated.
5. **Plan** - rotate the water to the most stage-sensitive crop, accept a smaller pass, or wait for the drought to ease - and check the yield effect at harvest.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read water supply | Water desk > Water card | Field or right picker | Severity band, capacity mm and LPM, used and remaining ML, pumping energy per ML, priority year |
| Plan an irrigation pass | Irrigation wizard | Field, crop, depth mm | Litres required, capacity check, clamps, energy estimate and the annual-limit check before dispatch |
| Irrigate | Wizard > Confirm | Field, depth | The engine delivers or clamps; energy and limit are settled; a notice is posted for any clamp |
| Acquire a water right | Water desk > Rights | Field, years | The annual limit, the well, and the cost previewed |
| Read a refusal | Wizard or inbox | - | The shortfall, the capacity at the time, and the enabling action |
| Review the season | Water desk > Season | - | Delivered ML, energy paid, refused or clamped passes, and the harvest attribution |

- **Control specificity:** the irrigation wizard is a field picker (name, crop, stage, acres, remaining right) plus a depth number input with a stepper and quick chips (5 / 10 / 25 mm); the right picker in the Acquire form lists each right with its priority year and remaining ML, never a right id.
- **Bounds, units, defaults:** depth is bounded by the shortfall the wizard computes - the input clamps to the deliverable litres with the reason at the field - and defaults to the last depth on that field or the crop stage's need, whichever is smaller; mm for depth, ML for volume, LPM for flow.
- **Picker over id:** the field picker shows each field's well capacity beside it, so the player chooses a field, not a well identifier.

## Screens and panels

- **Water card:** the drought severity as a named band with the capacity discount beside it ("Severe drought - well capacity 75% of normal"), the well's LPM and condition, the annual limit as used/left with a bar, and the pumping energy as kWh/ML and cents.
- **Irrigation wizard preview:** a three-line receipt - "Field 2 needs 41 ML for 25 mm. Well delivers 31 ML today. 10 ML short." - then the energy line and the annual-limit line, each with its own state.
- **Clamp notice:** "Your pass was reduced to 31 ML because of the drought-discounted well. 31 ML were applied and charged."
- **Refusal card:** the reason in plain words, the drought severity, and three buttons - reduce depth, choose another field, read the rights.
- **Field water row:** the field's rights, used ML, well capacity and whether the crop is in a peak stage window.
- **Empty state:** "No water right on this field yet. Acquire one from the Water desk to plan a pass."

## Feedback and consequences

- **Before commitment:** litres needed, litres deliverable, any clamp, the energy cost and the annual limit after the pass - all labelled estimates until the engine settles.
- **After commitment:** the delivered depth, the energy charged, the limit consumed, and the field moisture delta; a clamped pass posts a notice that names the drought, not a generic error.
- **Warnings:** a peak-stage window open with low remaining capacity, the annual limit nearly used, and days since the last pass during a dry stretch.
- **Never hide:** that severity discounts capacity rather than the right itself, that pumping energy is charged per delivered megalitre, and that the season's profit comparison is against a non-drought counterfactual which the player only sees as a summary, not a fantasy alternate run.
- **In-dialog receipt:** the pass settles on a receipt in the wizard - field, depth requested and applied, ML delivered and charged, energy in cents, annual limit left - with "Irrigate another field" before Done.
- **The deal is visible before commitment:** the three-line preview (ML needed, ML deliverable, shortfall) sits above the energy and limit lines, so the clamp is known before Confirm, not discovered in the notice.

## Progression and unlocks

- **New player:** one field, one right, a hose-and-well beginning; the drought is mild and the clamp is small.
- **Mid game:** multiple fields with rights, peak-stage timing, and the choice of where the scarce water goes.
- **Later:** priority years and seniority, multiple sources, and the season recap that shows what the drought cost versus a normal year.

## Failure and recovery

- "Not enough well capacity for this pass. You asked for 41 ML; the drought-discounted well can deliver 31 ML." -> Reduce the depth or choose another field; the shortfall is shown.
- "The annual limit on this right has 6 ML left." -> The wizard caps the input and offers a different right.
- "No water right on this field." -> The rights panel enables acquisition.
- "Pumping energy is higher in drought: this pass costs 4,300 cents." -> The cost stays in the receipt, not a surprise on the cash line.
- Every refusal and clamp stays in the journal with the numbers and the enabling action.

## Workers and automation

- A scheduled pass is a work order with the pivot or pump, the operator and the phase; the queue shows what it waits on.
- Automation may re-plan a pass within the remaining capacity, but it never spends past the annual limit and every auto-planned pass appears in the queue with its clamp preview.

## Accessibility and comfort

- Keyboard path: Water card -> wizard -> preview -> confirm, focus returning to the card.
- Capacity, limit and energy are text plus a bar; the drought band is a word ("Severe") not just an amber colour.
- Units are consistent: mm for depth, ML for volume, LPM for flow, kWh and cents for energy; tabular figures throughout.
- Reduced motion: the capacity bar snaps and the field moisture gauge settles without animation.
- "Megalitre", "priority year" and "curtailment" are explained in one-time tooltips.
- Keyboard: Water card -> Plan a pass -> field picker -> depth stepper -> Review -> Confirm, with Escape closing the wizard and focus returning to the Water card; the capacity bar is announced as "well capacity 31 of 41 megalitres needed".
- 360 px: the Water card's rows (severity, capacity, used/left bar, energy) stack with wrapping labels and the wizard preview lines wrap instead of scrolling sideways; the depth chips and Confirm are 44 px targets.
- The severity band is a word, the capacity bar carries its number, and the bar's accessible name contains the visible band word; axe is clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need water, irrigation exists, and a water right is a permission.
- **Likely misconception:** "A valid right means the water will flow." The correction: the right sets the annual limit, the well sets the flow, and the drought discounts the well - three separate bars on the card, refused at the well.
- **First success:** seeing the wizard say exactly how many megalitres short the pass is, then reducing the depth and getting a clean pass.
- **Teaching order:** right -> limit -> well capacity -> drought discount -> energy -> stage timing -> yield.
- **Safe practice:** practice mode with a shallow pass on a low-value field; the clamp is visible and the energy cost small.

## Usability risks

- **The drought is blamed on the right** - prevention: the card labels the discount "well capacity, due to drought" beside the untouched annual limit; recovery: the refusal card names the well, not the right.
- **Capacity mm is confused with annual limit ML** - prevention: two separate rows with different units and a one-line "what this means"; recovery: the wizard shows both checks separately.
- **Trust risk: the well capacity is read as exact** - prevention: show it as derived from LPM x condition x drought severity, with the severity band and the input values visible on hover or expand; recovery: the rights panel lists the inputs.
- **A clamped pass is mistaken for theft or a bug** - prevention: the clamp notice quotes the applied and intended volumes and the charge; recovery: the journal entry links to the drought notice.
- **The depth input is disabled past the shortfall with no reason** - prevention: the input clamps on blur and writes "the drought-discounted well can deliver 31 ML today - 25 mm would need 41 ML" under it, with the reduce-depth chip as the enabled path; recovery: the refusal card repeats the shortfall and the annual limit left.
- **Well capacity is read as a settled measurement** - prevention: the card labels it "estimated from flow x condition x drought severity" with the severity band and input values one expand away; recovery: the rights panel lists the inputs and the season summary reconciles delivered ML.
- **A zero remaining right is read as unlimited** - prevention: a right with 0 ML left shows "annual limit used" and disables further passes on that field; recovery: the wizard offers another right or the next year.

## Emotional experience and pacing

- **Before:** dry worry - the crop is thirsty and the sky is empty.
- **During:** concentrated stewardship while allocating litres between fields.
- **After:** relief when the pass lands, or a fair frustration when it clamps - never confusion.
- **Peak and ending:** the peak is a well-timed pass saved at flowering; the ending is the season summary showing the drought's cost honestly. Remove helplessness: there is always a next valid move.

## Juice and feedback moments

- **Irrigation pass settles** (level 2): the field moisture gauge rises to the delivered depth and the energy cost posts; reduced motion: final gauge and cost; sound: soft water flow, opt-in.
- **Capacity clamp** (level 2): the wizard's needed bar stops at the well bar and the shortfall is labelled; reduced motion: static bars with the shortfall text; sound: one low note, opt-in.
- **Peak-window reminder** (level 1): the field row shows "flowering - peak water window" with the stage weight; reduced motion: static label; sound: none.

## Open questions

- Should the drought severity be a named band or a percentage, or both?
- Does the player understand well capacity better as a flow (LPM) or as a depth per day (mm)?
- When energy is not higher in drought, what honest copy explains the cost the player actually pays?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Water card shows drought severity, discounted well capacity and pumping energy before an order is planned.
- [ ] The wizard checks required litres against discounted capacity, the annual limit and the energy cost separately, each with its own state.
- [ ] A pass over capacity is refused or clamped with the shortfall and an enabling action, and the notice names the drought.
- [ ] Severity is derived from the active event, and the UI labels the capacity an estimate derived from its inputs.
- [ ] The energy actually charged matches the receipt, and a mismatch would be visibly reconciled in the season summary.
- [ ] A field left dry in drought shows water stress and the yield consequence at harvest.
- [ ] The field and right are chosen from pickers that show crop, stage, capacity and remaining ML; no id is typed.
- [ ] Depth is bounded to the deliverable volume with the shortfall written at the input, and defaults from the field's last pass or the stage need.
- [ ] The wizard previews the deal (needed / deliverable / shortfall, energy, limit after) before Confirm, and the receipt repeats the applied depth and charge.
- [ ] The capacity number is labelled an estimate derived from its inputs wherever it appears; a 0 ML right is not shown as unlimited.
- [ ] At 360 px the Water card and preview do not overflow horizontally, controls are 44 px, and axe is clean with the wizard open.
- [ ] A test names the behaviour: a pass over capacity is clamped at the well, the notice names the drought, and the energy charged equals the receipt.

## Core dependencies (out of scope)

- The drought severity derivation, the 25% capacity discount, the pumping efficiency and the 12 cents/kWh energy price are engine calibration; the UI displays them.
- Feasibility and the annual-limit gate are engine authority; the UI renders the decision and its inputs.
- Where the engine does not raise pumping energy in drought, the UI must show the flat energy price honestly rather than implying a drought surcharge.
- Yield loss from water stress and NAV settlement remain engine authority.
