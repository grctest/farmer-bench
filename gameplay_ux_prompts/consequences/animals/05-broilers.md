# Consequence audit: broilers - gameplay UX prompt

> Adapted from `prompts/consequences/animals/05-broilers.md`. Focus: the Guided Farm experience of density, litter, heat, mortality, processing refusal and recovery in the broiler batch.

## Player fantasy

You raise a batch of broilers from chick to market. You want to feel the grow-out - the brooder warmth, the feed phases, the weigh day - and the honest chain when the house slips: wet litter, a heat spike, a missed phase. And recovery should be a real decision: thin, fix the water, manage the litter, pull the load early or take the late discount - with the grade and the processor ticket telling you what it cost.

## Goals

- **See the baseline:** batch id, head, age, weight, phase, feed and water reserves, litter condition, brooder temperature, density against the cap, health and mortality state, withdrawal and quarantine.
- **Name the trigger:** an overcrowded pen, wet or ammonia-laden litter, a missed brooder check, a water failure, a skipped phase switch, heat exposure with no mitigation, or a sick bird.
- **Feel the first effect:** litter condition, reserve share, intake, health, disease severity and the care stamp change - visibly.
- **Watch it compound:** nightly litter decay and health debit, heat-intake loss, the phase-switch penalty, poor feed conversion, mortality and a compounding disposal charge accrue under clear bounds.
- **See it spread:** one sick bird reaches pen-mates through litter, brooder air, feed and water; the whole batch shares one processing load, so a contaminated batch can reject the load and delay other lots.
- **Find it again after the year boundary:** health, weight, phase, litter, mortality, disease, withdrawal, quarantine, the disposal clock and removal history survive the rollover.
- **Act on the first warning:** a house card that names the cause, severity, batch ids, deadline and the enabling action before the batch is lost.
- **Recover at a real cost:** thin, restore water, correct the phase ration, manage litter, mitigate heat, treat with withdrawal, pick up mortalities, depopulate or dispose - charged once and bounded, with residual damage kept.
- **Face the processor:** an underweight, sick, late or withdrawn load is refused or discounted - and a double-booked slot is a coded refusal, not a silent overwrite.
- **Reconcile:** head removal, meat-chicken lot provenance, processing fees, cash, receivables, disposal cost, indemnity and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk broiler house page, the brooder card, the phase and ration card, the litter card, the mortality pickup card, the processor queue, the disposal card and the sale gate.
- **Manual:** the poultry, species-husbandry and sales tool groups - brief.
- **AI cockpit:** the batch view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the house card: head, age, weight, phase, litter, water, mortality, any alert.
2. **Choose** the next action: water, phase ration, brooder check, litter, thin, vaccinate, pick up, deliver.
3. **Confirm** with the cost and the expected effect - and the phase-switch penalty.
4. **See** the weight, feed conversion and mortality settle and the journal line post.
5. **Review** whether the batch is back on track or the FCR damage is now permanent.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Place chicks | Hatchery / House | Count | Starts the batch where the hatchery seam is present |
| Feed / water | House > Feed | Quantity | Restores reserve; thirst and hunger tiers fall |
| Switch phase ration | Ration card | Starter, grower, finisher | Matches the age; an abrupt switch charges a penalty |
| Brooder check | Brooder card | - | Keeps chicks in the 24-35 °C band |
| Change litter | Litter card | - | Resets litter condition and stops the nightly health debit |
| Thin batch | House > Home | Head | Lowers density and disease pressure |
| Vaccinate / treat | House > Health | Programme, product | Raises coverage or treats; treatment starts withdrawal |
| Pick up mortality | Mortality card | Count | Removes dead birds and posts the disposal cost |
| Book processor slot | Processor queue | Plant, day, head | Reserves capacity; a double booking is refused |
| Sell / deliver | House > Sell | Head, slot | Quote from weight, grade, age and withdrawal |
| Depopulate / dispose | Health board, disposal card | Method | Ends the batch; disposal charges post |

- The phase switch is a labelled choice of starter, grower and finisher with the age each fits and the penalty of an abrupt change priced beside it; ration components are bounded numbers with the phase need shown.
- Mortality pickup is a bounded count from 0 to today's deaths, defaulting to all of them; thinning is bounded by head; the processor slot is a picker of plant, day and head where a booked slot stays listed, disabled, with its booking visible.
- Weight, grade and price are read-only engine values - the player never types a weight, grade or price into a field.

## Screens and panels

- **House header:** head, age in days, average weight, phase, feed conversion, mortality, withdrawal chip.
- **Brooder and litter card:** brooder temperature, litter condition, ammonia where the engine publishes it.
- **Phase card:** current phase against age, the ration components, and the switch penalty.
- **Mortality and health card:** deaths this day, the trend, disease severity, vaccination coverage.
- **Processor queue:** booked slots, remaining capacity, the minimum market age and the late-sale window.
- **Disposal card:** uncollected mortalities, the compounding charge, disposal options and cost.
- **Sale gate:** weight, grade, discounts, refusal codes and the release path.
- **Empty state:** "No broiler batch yet. Buy chicks or set eggs in the hatchery; a broiler house and brooder are required."

## Feedback and consequences

- **Before commitment:** the cost and effect of a phase switch, the delivery quote and any late discount, the disposal cost.
- **After commitment:** the weight, feed conversion, mortality and the journal line.
- **Warnings:** over the density cap, litter wet, brooder temperature out of band, heat band, water low, phase gap, mortality rising, withdrawal active, late-sale window open.
- **Never hide:** a late-sale discount, a condemned load, a compounding disposal charge, or the fact that recovery is partial.
- **Receipt:** a phase switch, a mortality pickup and a delivery each end on a receipt with the weight and feed-conversion delta, the cost and the grade; a refused load receipt keeps the code and the release action until dismissed.
- **The deal before commitment:** the late-sale window shows the discount in dollars and the ticket preview shows kg × price before confirm; the disposal card shows tonight's compounding charge before the pickup.
- **Estimates stay estimates:** the grade and the processed weight are estimates until the processor ticket, and a missing ammonia reading says "not published", not clean.

## Progression and unlocks

- **New player:** place a small batch, keep water and brooder right, and get it to market.
- **Mid game:** phase rations, litter, heat, mortality pickup.
- **Later:** processor capacity and slots, HPAI standstill and depopulation, disposal economics, year-boundary carry-over.

## Failure and recovery

- "The house is over its cap. Density is costing gain and raising disease pressure." -> Thin.
- "The litter is wet and ammonia is rising. Health is debited each night." -> Change litter.
- "The brooder is outside 24-35 °C. Chicks are losing health." -> Adjust.
- "The batch is still on the starter ration at its age. Growth is falling." -> Switch phase.
- "Water is out. Thirst tiers are climbing and mortality will follow." -> Repair.
- "The batch is under the minimum market age." -> Wait.
- "The batch is past the late-sale window. The load will be discounted." -> Deliver.
- "The processor refused the load: withdrawal active." -> View withdrawal.
- Every refusal keeps the batch selected and names the next valid action.

## Workers and automation

- Daily chores are work orders: feed, water, litter, mortality pickup. The crew panel shows who is assigned and what is skipped.
- Processor booking is a job with a slot; the plan queue can stage water -> litter -> phase -> deliver.

## Accessibility and comfort

- Keyboard path: batch list -> house page -> tab -> action -> confirm.
- Phase, disease, withdrawal and standstill are icon + text.
- Numbers in kg, grams, °C, days and dollars, tabular and with units.
- Reduced motion for the growth gauge; no flashing on a mortality or heat event.
- Plain copy for feed conversion, phase, condemn, withdrawal and standstill, with a tooltip on first use.
- At 360 px the mortality trend and the phase table stack without horizontal scroll; phase and withdrawal chips are icon + text; deliver and thin are 44 px targets.
- Axe clean on the house page with the phase and delivery dialogs open; the "Deliver batch" name includes the head count it will send.

## Player mental model and learnability

- **Prerequisites:** chicks need warmth, clean litter, water and the right feed phase; a batch is sold as a group.
- **Likely misconception:** "more feed makes more meat." Feed conversion shows feed per kilogram of gain, and a missed phase or a heat spike makes that number worse.
- **First success:** a batch that reaches market weight with a good grade.
- **Teaching order:** brooder -> water and feed -> phases -> litter -> heat -> mortality -> processing -> disposal.
- **Safe practice:** practice mode; a phase switch is previewed with its penalty; a delivery is previewed.

## Usability risks

- **A late batch looks the same as an on-time one** - prevention: the header shows the late window and the discount preview; recovery: deliver now or accept the discount.
- **Mortality is read as noise** - prevention: the mortality card shows the trend and the compounding disposal charge; recovery: pick up and dispose.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and the days remaining; recovery: link to the health board.
- **Trust risk: the grade quote is an estimate until the processor settles** - prevention: label the estimate; recovery: the ticket shows the final grade.
- **The phase penalty is discovered after the switch** - prevention: the preview compares the current and new phase and prices the abrupt change; recovery: the receipt keeps the penalty and its date on the record.
- **A mortality spike is dismissed as noise** - prevention: the pickup card pins the trend and the compounding charge; recovery: dispose and watch the charge stop on the next receipt.

## Emotional experience and pacing

- **Before:** the buzz of a new batch.
- **During:** the heat of grow-out, and a mortality spike that demands a decision.
- **After:** pride at a clean load, or the sober accounting of a condemned one.
- **Peak and ending:** weigh day is the peak; the processor ticket is the ending. Remove grind, keep care.

## Juice and feedback moments

- **Chicks placed** (level 3): the brooder fills and the count settles; reduced motion: static count; sound: chirps, opt-in.
- **Weigh day** (level 2): the average weight ticks to the settled number; reduced motion: final number; sound: none.
- **Load settles** (level 3): grade, kilograms and deductions land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.
- **Mortality pickup** (level 1): the counter drops and the disposal cost posts; reduced motion: static counter; sound: none.

## Open questions

- Should the hatchery be required or optional for a first batch?
- How visible should ammonia be when the engine only publishes litter condition?
- Should the late-sale discount be soft or sharp for a first-time player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Density above the cap refuses placement and prices welfare.
- [ ] A missed or abrupt phase switch shows the penalty and the feed-conversion loss.
- [ ] Heat and water failure reduce intake and raise mortality visibly.
- [ ] A rejected load is refused at every outlet and the batch stays inspectable.
- [ ] Late delivery shows the discount before the confirm.
- [ ] Disposal charges are visible and do not compound unseen.
- [ ] HPAI standstill and depopulation are shown with their limits and the history kept.
- [ ] The phase switch is a labelled choice with each phase's age range and the abrupt-change penalty priced before confirm.
- [ ] Mortality pickup and thinning are bounded counts; the processor slot picker disables a booked slot and shows its booking.
- [ ] The delivery receipt shows weight, grade, deductions and cash; a refusal keeps the code and the release path.
- [ ] The house page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the phase and delivery dialogs open.

## Core dependencies (out of scope)

- Growth curves, feed conversion, phase penalties and mortality are engine calibration; the UI displays them.
- Grade, minimum and late market days, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
