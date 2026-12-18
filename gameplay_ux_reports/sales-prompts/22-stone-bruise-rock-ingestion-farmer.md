# Stones, bruising and rock ingestion - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/22-stone-bruise-rock-ingestion-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the field observation publishes stone load, the crop ceiling and a bruise-risk percent, the Crop desk's pass planner shows them with a stone-pass verb, and harvest prices stone bruising into the lot grade and posts rock damage as a repair bill with machine downtime, which the Equipment and Work Orders desks display. But the field card has no risk badge, the harvest dialog previews neither dockage nor strike risk, no rock-trap control exists, and the sale never names the bruise dockage it applies.

## What the prompt asks for

- Stone risk readable before harvest: which fields are stony and what that means for sale value.
- Bruise dockage as a visible line on the sale, not a mystery haircut.
- Rock strikes dramatic and fair: a real repair bill, real downtime and clear prevention.
- Mitigation rewarded: rock trap, slower harvest or a hired operator should show a payoff.
- Machinery and crops in one story: the field's condition affects both the harvest and the year.
- Guided Farm: field card with a stone-risk badge, harvest preview, root-crop lot card with a bruise-dockage row, machinery card with condition and a downtime banner.
- Manual: soil-read panel, harvest form, repair work order, root-crop sale form.
- AI cockpit: scouting, harvest and repair decisions with the risk seen and the dockage or repair cost received.
- Failure states: rock strike, field too stony for the header, high dockage, blocked work orders.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, trays and desks), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stone risk visible before harvest | partial | partial | no | The pass planner's Stone row shows load against the crop ceiling (`field-pass-planner.tsx:55-115`) from the field observation (`observe-views.ts:3460-3480`); the field card itself has no badge. |
| Risk explained in one sentence | yes | yes | no | `stoneSurvey` writes "Above tolerance (N > ceiling): picking pays" or the skip sentence (`field-ops-plan.ts:36-75`). |
| Scout a field | yes | yes | no | A `stone-pick` action is opened from the planner button with the field prefilled (`field-pass-planner.tsx:105-111`). |
| Harvest preview of bruise dockage and strike risk | no | no | no | `stoneBruiseDockagePct` (0-12%) and `stoneDamageProbability` (0-30%) exist (`soil-grading.ts:324-333`) but no preview shows them; the harvest dialog is the generic schema form (`action-dialog.tsx:470-505`). |
| Fit a rock trap | no | no | no | Harvest reads `harvestMachine?.rockTrap?.engaged` (`crop-completion-harvest.ts:1074-1076`) and the state holds it (`land-state.ts:78`); no UI exposes it. |
| Repair with cost and downtime | partial | partial | no | The machine card shows Down, repair days and condition (`equipment-desk.tsx:256-285`); the repair section lists parts, labour, total and downtime (`:761-780`, `:1750-1758`). |
| Downtime blocks work orders | partial | partial | no | Work orders print "machine held for Nd more" (`work-orders-desk.tsx:443-446`) and "machine service due" (`:144-145`). |
| Bruise dockage on the sale | partial | partial | partial | Bruise caps the grade at settlement: 10% drops US No. 1 to No. 2, 25% to sample (`market-sale-paths.ts:492-520`); the sale ladder never names bruise (`sale-estimate.ts:36-144`). |
| Root-crop lot card bruise row | no | no | no | `bruisePct` is stamped on the harvest lot (`crop-completion-harvest.ts:1418`, `:1511`) but the storage passport never reads it (no bruise field in `storage-desk.tsx`; verified by search). |
| Clean-field comparison recap | no | no | no | No surface compares a stony harvest with a clean-field counterfactual. |
| Empty state | no | no | no | The planner prints "No stone survey reported." (`field-pass-planner.tsx:235-237`), not a teaching empty state. |

## Gaps

- **Stone risk is trapped in the pass planner.** It is mounted in the Crop desk (`crop-desk.tsx:2040-2042`), and neither the field card nor the selected-entity summary carries a badge, so a field's risk is invisible unless the player opens that tool.
- **The harvest dialog is a generic form.** It does not show expected bruise dockage, strike chance, machine wear or the cost of protection, although the inputs are projected (`observe-views.ts:3460-3480`; `soil-grading.ts:324-333`).
- **There is no speed control and no rock-trap toggle.** The engine reads a trap the player cannot fit (`crop-completion-harvest.ts:1074-1076`), and no harvest-speed parameter exists in the tool schema.
- **Rock damage is posted in the ledger and downtime is stamped on the machine** (`crop-completion-harvest.ts:498-554`), but the outcome details do not connect the strike to the field, the stone load or the blocked orders.
- **The Equipment desk shows a repair quote but no banner explaining that specific work orders are waiting on that machine.** Work orders carry the hold days (`work-orders-desk.tsx:443-446`); the dependency list is not projected.
- **The sale applies the bruise cap without naming it.** The player sees a lower grade (`market-sale-paths.ts:492-520`), not a dockage line, and `estimateSale` has no bruise row (`sale-estimate.ts:36-144`).
- **Bruise percent is persisted on the lot but never read** in the lot passport or sale ladder (`crop-completion-harvest.ts:1418`, `:1511`; no bruise field in `storage-desk.tsx` or `sale-estimate.ts`, verified by search).
- **No mitigation trade-off is shown anywhere:** the prompt's "slower pass = less dockage, more days" has no control to demonstrate it.
- **No post-harvest recap compares what a clean field would have paid.**
- **The planner's "after pass" figure is a view-side assumption, not a solved result.** It subtracts one load point and caps at 3 (`observe-views.ts:3469-3476`), so a player could read it as the guaranteed result of a stone pass.
- **The load scale is unexplained.** Stone load is a 0-3 index, worth 4% bruise dockage and 10% strike chance per point (`soil-grading.ts:324-333`), but the UI labels it only "load" with no scale or dollar meaning.

## Proposed UX

- **Stone-risk badge** on the field card and selected-entity summary: Low / Medium / High as text + shape, with one sentence ("Stony ground: lifting potatoes here bruises 8% of the lot") and a `Scout` verb.
- **Harvest preview** in the harvest dialog: expected bruise dockage as a labelled range, rock-strike chance, machine wear, and a `Protect` toggle showing its cost; changing harvest speed updates all three live once the engine supports it.
- **Rock-trap control** on the machine card's upgrade section with cost, fit state and expected bruise reduction.
- **Machinery downtime banner** on the farm map and Equipment desk: "Harvester down 3 days - repair or rent", listing the work orders that depend on it with `Repair now`, `Rent replacement` and `Reschedule`.
- **Root-crop lot card** row: bruise %, dockage in cents per unit and as a share of gross, with an expander naming the cause (stone load, digger, delay).
- **Sale ladder line** named "Bruise dockage (US No. 2)" so the grade haircut is attributed, not implied.
- **Clean-field recap** after the first stony harvest: "A clean field would have paid X more", tied to the stone load.
- Primary flow: field → risk badge → Scout → Harvest preview → protect or slow → strike or lot → repair banner → sale with dockage line.

## Data and server needs

- Project `stoneDamageProbability`, `stoneBruiseDockagePct` and the crop sensitivity into the harvest preview (`soil-grading.ts:324-333`, `:368-383`).
- Project the rock-trap state and its fit/cost into the machine record (`land-state.ts:78`; `crop-completion-harvest.ts:1074-1076`).
- Include the rock-strike repair posting and downtime stamp in the outcome details tied to the field and machine (`crop-completion-harvest.ts:498-554`).
- List the work orders blocked by a machine's hold (`work-orders-desk.tsx:443-446` already shows hold days; the dependency list needs a projection).
- Expose `bruisePct` on the lot passport and in `SaleableLotView` so the ladder can name the cap (`protocol.ts:1164-1196`).
- Publish the speed/dockage trade-off options from the engine rather than inventing them in the UI; neither the speed parameter nor the trap action exists yet.
- Add the clean-field counterfactual to the harvest report, computed from the same stone load and crop.

## Accessibility

- Stone risk uses three labelled shapes (low, medium, high) with text, never colour alone.
- Dockage shows as both a percentage and a money amount in the player's currency.
- The strike event has a text summary plus a replay-free description; reduced motion skips the shake. The reduced-motion block already exists (`global.css:216-224`).
- Numbers use tabular figures and explicit units; stone load needs a scale, not a bare index.
- At 360 px the field tint has a list fallback, the preview table stacks without overflow, and speed controls are 44 px. Shared buttons are 24-36 px today (`button.tsx:23-30`).
- The risk badge's accessible name is its shape and text ("high stone risk"), and dockage is announced as both a percent and a money amount.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (crop, stage, acres) and a machine condition badge, and knows harvest uses the harvester.
- **Likely misconception:** stones only hurt machines. Bruising cuts sale value even without a strike, so the lot card must show the bruise dockage line, not just a repair bill.
- **First success:** scout a stony field, fit a trap or slow the pass, harvest, and see the bruise score on the lot with its dockage in cents per unit.
- **Teaching order:** risk badge and map tint → scouting → speed trade-off → rock trap → strike and repair → dockage at sale.
- **Safe practice:** a low-risk starter field, a preview that recalculates dockage when speed or protection changes, and a practice sale of a bruised lot with the dockage explained.

## Usability risks

- **Reading "high stone risk" as a ban on harvesting** - prevention: the badge says risk, not prohibition, and lists mitigations; recovery: the preview recalculates strike chance and dockage as speed or trap changes.
- **Booking work orders while the harvester is down** - prevention: the downtime banner lists every dependent order; recovery: repair or rent from the same banner.
- **Trusting the bruise score as arbitrary** - prevention: the lot shows dockage as cents per unit and as a share of gross; recovery: expand for the cause and the clean-field recap.
- **Fitting a rock trap without seeing the payoff** - prevention: the upgrade preview shows cost against expected bruise reduction; recovery: the trap can be deferred until after a scout.
- **A disabled harvester with an invisible reason** - prevention: a machine in downtime is disabled with the remaining days and the repair/rent action beside it; recovery: repair or rent from the same picker.
- **The preview dockage read as the settled dockage** - prevention: the range is labelled "(estimate)" and the sale shows the actual dockage with the reason for any difference; recovery: the lot's expanded line attributes it.

## Emotional experience and pacing

- **Before:** caution and curiosity - "is this field worth harvesting?"
- **During:** focus at the harvest confirm, where strike risk and dockage sit side by side.
- **After:** relief on a clean pass; fair frustration after a strike, with the bill explained rather than sprung.
- **Peak and ending:** the rock-strike event card is the peak; the sale with the dockage line is the ending. Remove helplessness: there is always a mitigation or a repair path.

## Juice and feedback moments

- **Scout reveal** (level 2): risk zones tint onto the field map and the badge fills; reduced motion: instant tint with a legend; sound: none.
- **Harvest preview toggle** (level 1): speed and trap changes update the dockage range and strike chance live; reduced motion: same; sound: none.
- **Rock strike** (level 3): the machine jolts, the condition bar drops and the repair card slides in with its cost; reduced motion: static repair card with the cost; sound: a thud, opt-in (the four current cues are success/failure/milestone/click, `sfx.ts:4`).
- **Dockage on sale** (level 2): the bruise line counts down from gross to net; reduced motion: final numbers; sound: none.

## Open questions

- Is a low/medium/high badge enough to decide, or does the student need a stone-load number?
- Does a rock strike feel fair on a scouted field, or does scouting need a clearer payoff first?
- Which mitigation do students reach for first, and does the UI put it where they look?

## Acceptance criteria

- [ ] Stone risk is visible before harvest and explained in one plain sentence.
- [ ] The harvest preview shows expected bruise dockage and rock-strike risk before commitment.
- [ ] The bruise dockage on the receipt equals the previewed dockage, or the preview shows a range and the reason for the final value.
- [ ] A rock strike produces a real repair cost and real downtime that blocks listed work orders.
- [ ] A mitigation (trap, speed, operator) shows its cost and expected reduction before it is applied.
- [ ] The player can always see which field and machine caused a loss.
- [ ] The result appears in the journal and inbox and links to the field, lot and machine.
- [ ] The harvest preview shows dockage as a labelled estimate range, and the sale shows the actual dockage with a reason for any difference.
- [ ] Every field and machine is a picker with its state (stone risk, condition, downtime) shown, and a disabled machine says why.
- [ ] Speed options are bounded and each shows its days/dockage trade-off in units before Harvest.
- [ ] At 360 px the preview and the map's list fallback do not overflow, controls are 44 px, and axe is clean with the harvest dialog open.
- [ ] A test names that a rock strike's repair cost and downtime block the listed work orders.

## Core dependencies (out of scope)

- Stone distribution, rock-strike probability, bruise sensitivity and repair costs are engine calibration (`soil-grading.ts:324-333`; `crop-completion-harvest.ts:498-554`).
- Soil maps and field conditions come from the environmental and crops systems.
- Machine wear and downtime scheduling are machinery-system rules; the UI only presents them (`work-orders-desk.tsx:443-446`).
- A harvest-speed trade-off parameter and a rock-trap fitting action must exist in the engine before the UI can show them.
