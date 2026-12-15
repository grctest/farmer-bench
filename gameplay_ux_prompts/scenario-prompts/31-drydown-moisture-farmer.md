# Grain dry-down and moisture farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/31-drydown-moisture-farmer.md`. Focus: the Guided Farm experience of a moisture-disciplined grain enterprise over a full season.

## Player fantasy

Moisture is money. Grain comes off the field wet and alive; every point of moisture is weight you paid to haul and heat you must pay to remove, and every warm wet day in a bin is risk you can almost smell. You want to feel like a grain keeper: cutting at the right moisture, drying in batches you understand, aerating with the weather, and selling a lot that is still sound.

## Goals

- **Know the moisture**: field harvest moisture, lot moisture, equilibrium moisture, humidity, wet-holding clocks and safe-storage thresholds - distinguished before harvest.
- **Time the cut**: read dry-down, shatter risk for soybeans, moisture-coupled loss and the cost of delay.
- **Dry deliberately**: understand batch capacity, accepted versus overflow bushels, target moisture, fuel, cost, heat damage and grade.
- **Aerate to equilibrium**: use the current humidity, know the fan cost, and get a clear "safe or not" answer.
- **Manage wet-grain risk**: holding clocks, mycotoxin index, silo heating, bin prep and mixing, and the Night shrink.
- **Sell sound grain**: compare outlets on moisture rejection, shrink and drying charges, grade, mycotoxin, lien, delivery and price.
- **Learn the year**: did dry handling pay, and did wet handling cost - in fuel, shrink, dockage and spoilage?

## Where it appears

- **Guided Farm:** a Grain desk with Field, Lots, Dryer, Aeration, Risk and Sell tabs; the storage card; the weather strip; suggestion cards ("Lot C-2 is 2 points above safe storage - dry today"); journal lines and inbox alerts.
- **Manual:** the storage and logistics tool groups (`manage_storage`, `store_grain`, `settle_elevator`, `sell_spot`) with lot and bin pickers - brief here.
- **AI cockpit:** a moisture view showing calls, lot moisture and risk deltas, and rejected-call codes - brief here.

## Core loop

1. **Notice** the Grain card: lots with moisture, temperature risk, the wet-holding clock, the safe-storage target and the dryer status.
2. **Choose** the next move: cut, estimate, dry, aerate, prep or mix, sell.
3. **Confirm** after a preview of bushels, moisture removed, fuel, cost and the expected shrink - estimates labelled.
4. **See** the result: the lot's new moisture and quantity, the fuel ledger line, the grade, the risk change, cash on sale.
5. **Plan** the next batch - or the sale - while the grain is still sound.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check moisture | Grain desk | - | Field moisture, lot moisture, equilibrium, humidity, clocks |
| Cut a field | Field > Harvest | Field, machine, operator | Creates a harvested lot with moisture, loss and grade |
| Estimate drying | Dryer > Estimate | Lot, target | Fuel, hours, cost and expected shrink - labelled estimate |
| Dry a batch | Dryer > Dry | Lot, batch | Accepted and overflow bushels, fuel, grade change, ledger |
| Store grain | Storage > Store | Lot, bin | Records occupancy and storage risk |
| Aerate | Aeration > Aerate | Lot, airflow, hours | Equilibrium progress and fan cost |
| Prep or mix a bin | Storage | Bin | Records bin preparation and mixing |
| Sell | Sell | Lot, outlet, quantity | Ticket with moisture shrink, drying charge, grade and net |
| Settle elevator | Elevator | Lot, delivery | Applies elevator drying and shrink charges |

- Lot, bin, machine and operator are pickers with moisture, occupancy or shift shown inline; dryer batch size is bounded by the dryer's capacity and defaults to what fits, airflow and hours are bounded numbers with a unit and a per-hour fan cost shown live.
- The dry and aerate forms show current state beside the choice: lot moisture now, target moisture, equilibrium moisture and outside humidity now (or "unavailable") - so a batch is planned against real readings.

## Screens and panels

- **Grain header (always visible):** lots with moisture, temperature risk, wet-holding clock, safe-storage target and dryer status.
- **Field moisture card:** current moisture, dry-down rate, days to the target, shatter risk for soybeans, and the forecast band.
- **Lot passport:** moisture now, quantity now, origin, grade, risk badges and days in storage.
- **Dryer:** the batch queue, capacity, accepted versus overflow bushels, the target, a fuel gauge and a heat-damage warning.
- **Aeration:** the outside humidity actually used (or an honest "humidity unavailable"), the equilibrium moisture, the fan cost per hour, and a safe-to-aerate verdict.
- **Risk panel:** mycotoxin index, silo heating, holding clock, and bin prep or mixing state.
- **Sale ticket:** gross bushels, moisture shrink, drying charge, grade discount and net.
- **Season view:** fuel, shrink, dockage, spoilage and sales.
- **Empty state:** "No grain stored yet. Harvest a field and the dryer card will show what fits."

## Feedback and consequences

- **Before commitment:** predicted harvest moisture, shatter risk, a dryer estimate with fuel and cost range, the aeration verdict, and the sale net with shrink.
- **After commitment:** the lot's moisture and quantity, the fuel ledger line, the grade, the risk change, and cash on sale.
- **Warnings:** the wet-holding clock, a rising mycotoxin index, silo heating, dryer overflow, moisture above safe storage, and an elevator rejection.
- **Never hide:** shrink, drying charges, paid versus gross bushels, estimate versus settled, or whether aeration humidity is available at all.
- **In-dialog receipt:** a dry batch ends on a receipt inside the dialog - accepted and overflow bushels, moisture before -> after, fuel, cost, grade change - staying until dismissed, with "Dry the next batch"; a sale reuses it with gross, shrink, drying charge and net.
- **Deal visible before commitment:** the dryer preview shows capacity, accepted versus overflow, fuel and cost range, and expected shrink marked as an estimate beside the confirm button; aeration shows the safe/not verdict and fan cost before it runs.

## Progression and unlocks

- **New player:** one field, one lot - "Harvest at the right moisture" -> "Dry one batch" -> "Store it safely".
- **Mid game:** aeration, bin prep and mixing, and the multi-outlet comparison.
- **Later:** a second wet/dry cycle and a season view that shows what wet handling really cost.

## Failure and recovery

- "This lot is at 18.4%; the safe-storage target is 13.5%. Dry or aerate now." -> the dryer and aeration cards stay one tap away.
- "The dryer accepts 800 bu per batch and 1,150 bu were queued. 350 bu overflowed back to the lot." -> a partial result, never reported as full success.
- "The elevator rejected this load: moisture is above 14%." -> dry first; the rejection stays on the ticket with the next action.
- "Aeration humidity is unavailable today, so aeration cannot be advised." -> an honest unavailable state, not a guessed number.
- "The dryer sets the target moisture for this batch." -> no editable field is offered for a control the engine does not accept.
- "This lot was already dried; a second drying charge would be a duplicate." -> the receipt shows the first charge.
- "The bin is not prepared for this lot." -> prep or mix from the storage card.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Hauling and the dryer are work orders: the queue shows the batch, the crew and when it runs.
- Fans and dryer controllers, once owned, appear as assets with condition and last run - always with a manual alternative.
- Night is when wet-holding clocks, heating risk and shrink advance; the risk panel shows the result with a cause.

## Accessibility and comfort

- Full keyboard path: map -> Grain desk -> tab -> lot -> dialog -> confirm, with focus trapped and restored.
- No color-only risk: wet, heating, dried, safe and rejected each carry an icon and a word.
- Units always: bu, %, °C, $/bu, gal, with tabular figures.
- The moisture and equilibrium charts have text summaries and table toggles.
- Reduced motion removes the gauge and count-up animations; the final numbers remain.
- 8th-grade copy; "equilibrium", "shrink", "aeration" and "mycotoxin" are explained on first use.
- At 360 px the Grain desk tabs scroll as a row and the dryer card stacks the fuel gauge under the bushel figures; batch inputs keep 44 px targets and no table forces horizontal overflow.
- Axe is clean on the Grain desk and with the dryer dialog open; the moisture gauge carries its number as text, and lot controls are named by crop, moisture and quantity, matching the passport.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; drying removes water and weight; equilibrium depends on humidity; a bin can heat.
- **Likely misconception:** "Drying is free weight loss, and drier is always better." The ticket shows shrink and fuel together, and the target is safe storage - not zero.
- **First success:** drying a batch to a safe target and watching the lot settle.
- **Teaching order:** moisture, cut timing, drying, aeration, risk, sale.
- **Safe practice:** practice mode; the dryer estimate comes before the batch; every sale is previewed.

## Usability risks

- **The dryer is assumed to take everything** - prevention: capacity and overflow are previewed; recovery: the partial-batch receipt.
- **The wet-holding clock is ignored** - prevention: a visible clock and a warning before risk rises; recovery: dry or sell.
- **Aeration is run without knowing the humidity** - prevention: the humidity source is shown, or an honest unavailable state; recovery: a clear non-advice message.
- **Trust risk: gross bushels are read as paid bushels** - prevention: the ticket shows gross, shrink, drying and net; recovery: the receipt keeps the same lines.
- **A missing humidity reading is read as dry air** - prevention: aeration shows "humidity unavailable - cannot advise" instead of a verdict; recovery: the aeration card offers the next reading or a manual check.
- **The wet-holding clock is a number with no urgency** - prevention: the clock turns into a warning card before risk rises, with the action; recovery: dry or sell from the card.

## Emotional experience and pacing

- **Before:** alertness at the scale - the grain is in hand but not safe.
- **During:** the rhythm of cut, dry, aerate, with the weather as a partner.
- **After:** satisfaction when a lot is sound; resolve when one spoils.
- **Peak and ending:** the first safely stored lot is the peak; the season reconciliation is the ending. Remove mystery shrink.

## Juice and feedback moments

- **Batch dried** (level 2): the moisture gauge falls to the target and the bushels settle; reduced motion: final numbers; sound: a dryer hum, opt-in.
- **Aeration runs** (level 1): the equilibrium marker moves toward the outside humidity; reduced motion: static marker; sound: none.
- **Risk alert** (level 2): a calm amber card with the lot, the cause and the action; reduced motion: static card; sound: one low note, opt-in.
- **Lot sealed safe** (level 3): the lot passport stamps "safe to store" and the season line settles; reduced motion: final stamp; sound: a warm chime, opt-in.

## Open questions

- Should moisture be shown as one number or as a range from the field estimate?
- Is the dryer or the bin the better place to teach shrink?
- How much of the equilibrium chart should a student ever see?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field moisture, lot moisture, equilibrium moisture and the safe-storage target are distinct numbers.
- [ ] A dryer preview shows capacity, accepted and overflow bushels, fuel and cost before the batch.
- [ ] A partial batch is reported as partial, never as full success.
- [ ] Wet-holding clocks and risk warnings appear before loss.
- [ ] Night shrink posts once with a cause.
- [ ] Aeration shows the humidity it used, or an honest unavailable state.
- [ ] The sale ticket separates gross bushels, moisture shrink, drying charge, grade and net.
- [ ] All outlets enforce the same moisture and grade gates.
- [ ] The season view reconciles fuel, shrink, dockage, spoilage and sales.
- [ ] No raw lot, bin or tool id is shown on the Grain desk; ids live only in the lot passport disclosure.
- [ ] Batch size, airflow, hours and target are bounded, unit-labelled and defaulted from the lot and dryer.
- [ ] The dryer and aeration dialogs show the current moisture and humidity state, and end on an in-dialog receipt with a repeat action.
- [ ] The Grain desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lot card.
- [ ] A test names the behaviour: aeration with no humidity reading renders "cannot advise", never a safe verdict.

## Core dependencies (out of scope)

- Dry-down, equilibrium moisture, moisture-coupled loss, shatter, mycotoxin and silo heating are engine models.
- Dryer capacity, fuel use and safe-storage thresholds are engine authority.
- Elevator shrink and drying charges are engine and catalog truth.
- Aeration humidity resolution and dryer target controls depend on engine support; unsupported fields must not be offered in the UI.
