# Label-compliant applicator farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/84-label-compliant-applicator-farmer.md`. Focus: the Guided Farm experience of reading the label before the tank is filled and living with what the rules allow over a full season.

## Player fantasy

You are the person who reads the label before the tank is filled. Every product has a rulebook - rate, crop, stage, buffer, wind, pollinators, re-entry, resistance - and your edge is knowing exactly which rule bites today. The fantasy is precision and lawfulness: a pass that is legal, effective and explainable, and a season with no rejected applications and no neighbours at the door.

## Goals

- **Read before booking**: crop and stage, product inventory, rate units, wind, buffer distance, bloom and pollinators, PHI/REI/plant-back clocks and resistance history.
- **Consult the label**: every product's rules - crops, stages, rates, buffers, pollinator notes, re-entry, plant-back and resistance group - coherent and visible.
- **Understand the gate**: know whether each condition blocks the pass, prices it, warns you, or is not enforced at all.
- **Handle zones and whole fields**: the same legal checks at creation and activation, per zone.
- **Live the consequences**: re-entry closure, a safety block, drift complaints, efficacy loss, resistance, and the PHI at harvest.
- **Close the season**: yield, cost, standing and penalties reconciled.

## Where it appears

- **Guided Farm:** the Spray desk with the Label card, Field conditions, Buffer map, Gate summary and Consequence panel; suggestion cards ("Buffer is short by 18 m for this product"); journal and inbox results.
- **Manual:** the field-work tool group (scout, label, spray, verify) with schema-driven forms and field pickers - brief here.
- **AI cockpit:** the label reads, spray bookings and rejected calls with their reasons - brief here.

## Core loop

1. **Notice** the field card: a pest above threshold, a bloom flag, a wind shift, a re-entry clock, a resistance warning.
2. **Choose** the product and the pass, and read the label before committing.
3. **Confirm** after the gate summary lists every check and its status.
4. **See** the result: the pass runs or is refused, coverage and cost post, the re-entry clock starts.
5. **Plan** the next window - harvest after PHI, rotate the mode of action - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout | Field card | Field | Records pest, weed and stage observations |
| Open the label | Label card | Product | Shows crops, stages, rates, buffers, pollinator notes, REI, PHI, plant-back and resistance |
| Check conditions | Field card | - | Shows wind, buffer distance, bloom, temperature and trafficability |
| Set the rate | Spray form | Rate, unit | Shows whether the rate is inside the label maximum |
| Check the buffer | Buffer map | Product, boom | Shows required versus available distance |
| Book the pass | Spray form > Book | Field, product, zone | Creates the work order or refuses with reasons |
| Handle a refusal | Gate summary | - | Shows blocked, warned, priced or not enforced with the detail |
| Record the pass | Execution card | - | Posts coverage, cost and the re-entry clock |
| Harvest after PHI | Harvest card | Field | Enforces the pre-harvest interval |
| Review the season | Season summary | - | Reconciles yield, cost, standing and resistance |

- **Spray form controls:** field and zone are pickers (zone select disabled until a field with zones is chosen, with the reason in text); product is a picker listing only inventory on hand with units; rate is a bounded number inside the label range with the unit chip the product uses and a default at the label midpoint; the boom width is a select that changes the buffer figure live.
- **Label card:** the rule table is real text with each row's label line cited; long sections collapse behind "More", and no rule is shown as an image the player must read by eye.

## Screens and panels

- **Label card:** product name, crops, allowed stages, rate range and units, buffer, pollinator note, REI, PHI, plant-back, resistance group - with a "source: label" chip.
- **Field card:** crop and stage, GDD progress, wind speed and direction, buffer distance to the nearest sensitive area, bloom status, soil moisture and trafficability.
- **Gate summary:** each check as a row with a status word - Blocked, Warned, Priced, Not enforced - and a one-line reason. This is the screen that prevents "why did it let me do that?".
- **Buffer map:** the field, the sensitive neighbour, the required ring and the actual distance, with a list view.
- **Zone picker:** whole field or a named zone, with the per-zone annual rate used so far.
- **Consequence panel:** re-entry hours, the safety block, the complaint risk, efficacy and resistance after the pass.
- **Empty state:** "No sprays yet. Scout a field first; the label card is only as useful as the product you bring to it."

## Feedback and consequences

- **Before commitment:** the rate against the maximum, the buffer against the requirement, the stage against the ladder, the re-entry and PHI clocks, and the resistance trend.
- **After commitment:** journal lines, the coverage and cash delta, the started re-entry clock, and any complaint or resistance change.
- **Warnings:** bloom and pollinators, wind, buffer shortfall, PHI near harvest, resistance pressure.
- **Never hide:** which rule is enforced and which is advisory - do not imply a rule bites when it does not.

- **In-dialog receipt:** booking ends with a receipt: field, zone, product, rate with unit, acres treated, cost, the re-entry clock start and the PHI date - plus `Do another`; a refusal ends in a card naming the single blocking rule, its label line, and the fix, keeping the typed values.
- **Deal before commitment:** the gate summary is the deal - every check row with status, the cost, the re-entry and PHI clocks - shown in full before Book; the receipt quotes the same rows, so a warned check cannot become a pass after the fact.

## Progression and unlocks

- **New player:** one field and one product; the label card and the gate summary are taught together.
- **Early:** the first refusal and the first rebooking.
- **Mid game:** zones, resistance rotation and PHI harvest planning.
- **Later:** a scouting programme, a resistance plan, and a season with no rejections.

## Failure and recovery

- "Blocked: re-entry interval is active for 12 more hours after yesterday's pass." -> The gate links to the clock and the crew schedule.
- "Blocked: the buffer is 15 m but the label requires 30 m to the sensitive crop." -> The map shows the shorter boom or a different zone.
- "Warned: bloom is open and pollinators are active. You may proceed at your own risk and standing." -> The consequence is stated before confirm.
- "This rate is above the label maximum. The pass is priced as over-application." -> The rate field shows the maximum and the cost.
- "Resistance group 11 has been used 3 times this season; efficacy is falling." -> The rotation suggestion names an alternative.
- Every refusal stays in the journal with a plain-language reason and the next valid action.

## Workers and automation

- The applicator must be certified, and the pass records who applied it; the crew panel shows who is qualified and free.
- The scheduler owns the pass timing, machine wear and fuel; the player owns the product, the rate and the zone.
- No automation sprays through a blocked gate; a queued pass re-checks the gate at activation.

## Accessibility and comfort

- The label is readable text with a table of rules, not a scanned image; long sections collapse.
- Rates show both units (L/acre and lb/acre) where the product uses them, with tabular figures.
- Status words accompany every color: Blocked, Warned, Priced, Not enforced.
- The buffer map has a text list of distances; the wind arrow has a direction and speed.
- Reduced motion removes map transitions; the distances and gates remain.
- 360 px: the label card, gate summary and buffer list fit one column with no horizontal overflow, the label table scrolling inside itself; 44 px targets on Book and on each gate row's detail toggle; axe has no serious/critical violations on the Spray desk and with the spray form open; each gate row's accessible name includes the status word it visibly shows.

## Player mental model and learnability

- **Prerequisites:** the student knows products have rules and crops have stages.
- **Likely misconception:** that a checker's first refusal equals the tool's behavior, or that a warning is a block. The gate summary must separate blocked, warned, priced and unenforced.
- **First success:** booking a fully compliant pass and seeing it work without a complaint.
- **Teaching order:** read the label -> check conditions -> book -> handle a refusal -> harvest after PHI.
- **Safe practice:** practice mode; the first passes are on a forgiving field, and a refusal never destroys the crop.

## Usability risks

- **A warning is read as a block, or a block as a warning** - prevention: an explicit status word and icon per row; recovery: the reason detail.
- **The buffer is guessed** - prevention: the map shows required and actual; recovery: a smaller boom or a different zone.
- **The PHI is forgotten at harvest** - prevention: the harvest card carries the PHI clock; recovery: the gate refuses early harvest.
- **A rule is assumed enforced when it isn't** - prevention: "not enforced in this run" is stated; recovery: no false confidence.
- **A refusal is read as a product ban** - prevention: the refusal names the single condition; recovery: fix it and rebook.
- **The Book button is disabled with no visible reason** - prevention: the blocking gate row is named beside the button; recovery: the row links to the field or clock that fixes it.
- **A missing buffer distance reads as zero metres** - prevention: the map says "distance not measured" rather than 0 m; recovery: the buffer check recomputes from the field geometry.
- **The re-entry clock is read as a suggestion** - prevention: it is shown as a closure with the crew blocked until it ends; recovery: the gate links the clock and the crew schedule.

## Emotional experience and pacing

- **Before:** focus - the label is in front of you.
- **During:** careful reading and a satisfying checklist of green statuses.
- **After:** confidence when the pass is clean; a lesson when it is refused.
- **Peak and ending:** the peak is a legal pass that visibly works; the ending is the resistance and season summary. Remove the feeling of arbitrary rules: every gate cites its label line.

## Juice and feedback moments

- **Gate passes** (level 1): each check row settles to "pass" in order and the book button enables; reduced motion: static rows; sound: none.
- **Pass completes** (level 2): coverage fills to the settled value and the re-entry clock starts; reduced motion: final values; sound: a soft sprayer hiss, opt-in.
- **Resistance warning** (level 2): a calm amber card names the mode of action and an alternative; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much label text should be shown before the student tunes out?
- Should warnings ever be hard blocks, or is the current split right?
- How do we teach the difference between a legal rule and an advisory without a lecture?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every gate row states whether it is blocked, warned, priced or not enforced.
- [ ] The buffer requirement and the actual distance are both shown before booking.
- [ ] The re-entry, PHI and plant-back clocks are visible and enforced at the right places.
- [ ] A zone pass and a whole-field pass receive the same legal checks.
- [ ] Harvest refuses inside the PHI and says how long remains.
- [ ] A resistance warning names the mode of action and an alternative.
- [ ] No raw tool name, JSON, product id or field id appears on the Spray desk or in the gate summary; the label reads as rules with their label lines.
- [ ] Rate is bounded by the label maximum with its unit and a default; zone is a picker; the boom width change updates the buffer figure live.
- [ ] The gate summary shows every check's status and current value (wind, buffer, stage, clocks) beside the choice, and the deal - cost, re-entry, PHI - before booking.
- [ ] Booking ends in an in-dialog receipt with the re-entry clock and PHI date; a refusal keeps the typed values and names one rule to fix.
- [ ] A missing measurement is worded as "not measured", never shown as 0.
- [ ] The desk and form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a short buffer blocks the booking with the required and actual distance shown, and a warned bloom gate is still recorded as warned on the receipt.

## Core dependencies (out of scope)

- The label table, stage ladder, buffer geometry and REI/PHI/plant-back clocks are engine authority.
- Drift deposition, resistance accumulation and complaint risk are engine/weather models.
- Spray efficacy, coverage and over-application pricing are engine rules.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
