# Planters and seeding - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/02-planters-and-seeding.md`. Focus: the Guided Farm experience of miscalibrated, mistimed and contaminated planting across three planters, and the stand that follows.

## Player fantasy

You are putting a whole season into the ground in a few days. You want to feel the precision of it - the seed plate, the depth, the downforce, the window - and then live with what you chose: an even stand that rewards care, or a patchy one that quietly costs yield all summer from a mistake made in an afternoon.

## Goals

- **See the baseline**: `planter_8row`, `planter_16row` and `potato_planter_4row` condition, hours, service, calibration ordinal, attachment and options, seed lots, field soil, weather, planting window and pending order.
- **Name the limit**: 75 / 150 hp, 6.1 / 12.2 / 3 m widths, 5 / 9 / 3 ac/h, T2 acquisition for the 16-row and the `potato` crop scope for the potato planter.
- **Feel the first effect**: an uncalibrated meter, a wrong seed plate, a cold soil, a contaminated lot - each changes the order preview, the lot card or the field plan that day.
- **Watch it compound**: population error, skips and doubles, uneven emergence, compaction from wet planting, wear and fuel uplift.
- **See the spread**: a thin stand reaches yield, later operations, the crop lot's grade and the buyer; a broken row unit consumes the tractor, the crew slot and the window.
- **Find it in the next crop year**: calibration ordinals, failed or thin stands, compaction and seed debt survive.
- **Act on the first warning**: a planting-window alert, a stand count below target, a frost warning, a contaminated-seed notice - each with cause, severity, field, deadline and enabling action.
- **Recover at a real cost**: recalibrate, clean, repair, reseed or replant, or replace - bounded, charged once, and the original stand loss still on the record.
- **Face the buyer**: a thin or contaminated lot is discounted at every outlet; a damaged planter sells for less.
- **Reconcile**: seed consumed, inventory, cash, repair and NAV settle exactly once.

## Where it appears

- **Guided Farm:** the Equipment desk planter tiles, the planting wizard (field, seed lot, population, depth, downforce), the stand monitor after emergence, the window strip, the care-due card, the repair shop and the field plan.
- **Manual:** the seeding and machinery tool groups - planter, seed lot and field pickers, calibration forms, service forms.
- **AI cockpit:** the job view with the order call, seed consumption, stand deltas and any rejected configuration.

## Core loop

1. **Notice** the planting card: window open for N days, soil temperature, seed lot ready or flagged, planter calibration overdue.
2. **Choose** the field, the seed lot, the population, the depth and the downforce - or choose to calibrate first.
3. **Confirm** in the wizard with acres, seed needed, expected population, estimated emergence and a clearly labelled range.
4. **See** the order settle: the field flips to planted, the seed lot loses bushels, the journal records the pass and the stand estimate.
5. **Return** at emergence to compare the actual stand with the target and decide: leave it, or pay to replant.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Configure planter | Machine > Configure | Tractor, planter, options | Rejects an underpowered or incompatible pairing or stamps a priced one |
| Calibrate | Care wizard > Calibrate | Planter, seed type | Advances the ordinal; reduces seed-rate error and fuel uplift |
| Plant | Field plan > Plant | Field, seed lot, population, depth, downforce | Creates the planted stand and consumes seed |
| Clean implement | Care wizard > Clean | Planter | Clears the fouling refusal after paying cleanout |
| Repair | Repair shop | Planter, row unit, parts | Restores bounded condition, posts downtime |
| Reseed / replant | Stand monitor | Field, seed lot | Pays a second pass; the original loss stays |
| Order seed | Shop > Seed | Variety, bag quantity | Stocks the seed lots with quality and contamination state |
| Test seed lot | Seed storage | Lot | Reports germination or contamination where the engine supports it |
| Sell planter | Auction house | Planter | Quote with condition deductions |
| Choose field and seed lot | Planting wizard | Field picker, seed lot picker with variety, quantity and contamination flag | Flags a short or contaminated lot before population is set |
| Set population and depth | Planting wizard | Population in seeds/ac bounded and defaulted from planter and crop, depth in cm or in bounded with the unit toggle | Shows expected stand as a labelled range and the seed needed for the acres |

## Screens and panels

- **Planter tile:** condition, hours, service ring, calibration chip (`planter` overdue / current), fouling chip, attachment stamp.
- **Planting wizard:** field summary (soil temp, moisture, window days left), seed lot card (variety, quantity, germination or contamination flag), population and depth sliders with the expected stand, and a final review with estimates labelled.
- **Window strip:** a timeline showing the optimal window, the late band and the void point, with today marked.
- **Stand monitor:** target population, counted stand, gaps and doubles as a simple field map, and the replant decision with its cost and expected outcome.
- **Seed lot card:** quantity, moisture, contamination or expiry chips, and the fields it was used on.
- **Empty state:** "No planter yet. Buy an 8-row planter and a tractor from the Shop; you will need seed and an open field."

## Feedback and consequences

- **Before commitment:** acres, seed bushels, expected population and emergence as a labelled estimate, fuel and hours, and the window band.
- **After commitment:** the planted field state, the seed lot delta, the journal entry and the stand estimate.
- **Warnings:** window closing, frost risk, cold or wet soil, planter uncalibrated, contaminated seed, row unit fault, tank reserve low.
- **Never hide:** that emergence was an estimate, that a replant doubles the seed cost without erasing the first loss, or that a compaction effect will persist into next season.
- **The deal before you commit:** the planting wizard shows acres, seed bushels, population and expected emergence as a labelled range, fuel and hours, the window band and the replant cost if the stand fails.
- **Receipt in the dialog:** after planting, the wizard shows the field planted, the seed lot before -> after, the stand estimate and the journal entry, with "Plant another field" and "Done".

## Progression and unlocks

- **New player:** the 8-row planter on the 75 hp tractor, one field, one seed lot; learn population, depth and the window.
- **Mid game:** the 16-row planter and T2 qualification, calibration as habit, seed contamination, replant economics.
- **Later:** the potato planter with its crop scope, multi-field planning, winter lay-up and year-boundary stand history.

## Failure and recovery

- "The 8-row planter needs 75 hp. This tractor provides 60 hp." -> Choose a compatible tractor.
- "The soil is 9 °C. Seed planted now may not germinate evenly." -> Wait, or accept the labelled risk.
- "The planter is past calibration by 12 days. Seed rate error is currently about a tenth high." -> Calibrate.
- "This seed lot is flagged contaminated. The buyer will refuse grain from it." -> Use a clean lot or accept a discounted end use.
- "The stand is 30% below target. Replant costs X seed and Y fuel; expected gain is Z." -> Replant or keep.
- Every refusal keeps the field and planter selected and names the next valid action.

## Workers and automation

- The crew panel shows who is bound to the planting order, their skill and the shift; a tired operator is a visible risk before it becomes an injury.
- A custom planting contractor is a dated booking with a window and a fee, shown as an alternative to the owned planter.
- The plan queue can hold a sequence: calibrate -> plant field A -> plant field B -> monitor stand.

## Accessibility and comfort

- Keyboard path: field -> planting wizard -> confirm -> stand monitor.
- Window bands, contamination and frost are icon plus text; the timeline has an accessible list view.
- Populations in seeds/ac, seed in bu, depth in cm or in with an in-app unit toggle.
- Reduced motion: the stand map does not animate; counts settle immediately.
- Population, downforce, emergence and compaction have plain-language tooltips.
- At 360 px the planting wizard is one field per row and the stand map has a text list beside it; no horizontal scroll.
- The population and depth sliders and Confirm are at least 44 px, and axe reports no serious or critical violations on the planting wizard.

## Player mental model and learnability

- **Prerequisites:** seed needs the right depth, spacing, moisture and temperature to emerge; a planter meters seed; a missed window cannot be recovered by more seed.
- **Likely misconception:** "more seed means more plants." The stand monitor must show that doubles waste seed and crowd plants, while skips leave gaps - population is a target, not a maximum.
- **First success:** planting one field inside the window and seeing an even stand estimate close to target.
- **Teaching order:** population -> depth -> window -> calibration -> soil conditions -> stand count -> replant -> contamination.
- **Safe practice:** practice mode; planting is previewed; the stand monitor lets the player compare leave versus replant before paying.

## Usability risks

- **A student trusts the target population instead of the stand** - prevention: the stand monitor compares counted versus target and labels the estimate; recovery: replant decision with expected gain.
- **The planting window is discovered after it closes** - prevention: the window strip is on the field card from the first day, with a deadline countdown; recovery: late-band penalties are shown and a cover crop or alternate crop is offered.
- **A contaminated seed lot is used unknowingly** - prevention: the lot card carries the contamination chip into the wizard and the preview; recovery: the lot stays traceable to the field and every buyer.
- **Yield blame lands on the wrong cause** - prevention: the field history keeps each pass with planter, calibration and conditions; recovery: the season summary itemises stand, weather and compaction contributions as the engine reports them.
- **A short seed lot is discovered at confirm** - prevention: the wizard shows seed needed against the lot quantity and blocks a short lot with the number; recovery: order seed or lower the acres.
- **The population slider is read as the stand** - prevention: the slider says "target" and the stand monitor says "counted"; recovery: the emergence comparison shows both side by side.

## Emotional experience and pacing

- **Before:** spring optimism with a clock running - the window is short and the field is waiting.
- **During:** careful tuning; the pleasure of a good setup and the small dread of a frost forecast.
- **After:** relief at an even stand, or the honest sting of a thin one and a considered replant.
- **Peak and ending:** the peak is emergence - the stand count arriving; the ending is harvest yield tracing back to the planting decision. Remove blame without removing cause: show the chain, not a scolding.

## Juice and feedback moments

- **Planting pass completes** (level 2): the field strip fills with rows and the seed counter ticks to the settled bushels; reduced motion: final strip; sound: a soft mechanical rhythm, opt-in.
- **Emergence stand count** (level 3): rows appear one by one and the stand number counts up to the settled value with gaps highlighted calmly; reduced motion: final map and number; sound: a light chime, opt-in.
- **Contaminated lot warning** (level 2): an amber card with the lot id and the fields it touched; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the stand estimate should be shown before planting versus discovered at emergence?
- Should replant be a single decision or a per-zone choice for students?
- Is the potato planter better taught in the same lesson as the row planters or later as a specialist?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting wizard shows window band, soil temperature and expected stand as a labelled estimate before dispatch.
- [ ] Calibration state changes seed-rate error and fuel visibly, not just a status chip.
- [ ] A thin or contaminated stand is traceable from the field card to the crop lot and the buyer.
- [ ] Replant is priced with seed, fuel and expected gain, and the first loss stays on the record.
- [ ] Seed consumption, repair and sale reconcile once in the ledger.
- [ ] Field, seed lot and planter are pickers; a short or contaminated lot is flagged in the wizard before confirm.
- [ ] Population (seeds/ac) and depth (cm/in) are bounded, unit-labelled, defaulted from planter and crop and honour the unit toggle.
- [ ] The wizard shows expected stand as a labelled range, not a settled number, and the receipt shows the stand estimate and seed consumed.
- [ ] The planting wizard fits 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A thin or contaminated stand is traceable from the receipt to the field card and the crop lot.

## Core dependencies (out of scope)

- Seed-rate error, emergence, frost gates, crusting and replant triggers are engine timing models; the UI displays them.
- Stand counts, yield factors and lot contamination are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
