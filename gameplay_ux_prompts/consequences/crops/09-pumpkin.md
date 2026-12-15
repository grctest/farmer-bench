# Consequence audit: pumpkin - gameplay UX prompt

> Adapted from `prompts/consequences/crops/09-pumpkin.md`. Focus: the Guided Farm experience of a hand-harvested specialty crop - vines, a short picking window, a cold-sensitive holding store and contract buyers who can refuse a bruised or chilled lot.

## Player fantasy

Pumpkins are the crop you can touch: heavy fruit under vines, a hand crew, a truck to the processor, a CSA box with your name on it. You want to feel the harvest as physical work with a deadline - pick before the frost, do not bruise the fruit, keep the holding shed cool but never below 10 °C - and you want a rejected load to mean something: no buyer, a fallback price, and a lot that cannot be relabelled into a premium.

## Goals

- **Baseline:** show the pumpkin field id, stand stage/GDD, soil temperature, pollination contract, queued hand-pick work, holding lots and opening NAV.
- **Trigger:** name the reachable omission - late or early planting, frost exposure, a skipped hand-pick, warm or chilled holding, or a buyer rejection, and the public action that reaches it.
- **Immediate damage:** show the first persisted stand, fruit-quality, inventory, work-order or liability change.
- **Delayed degradation:** let GDD shortfall, fruit-set loss, frost and chilling injury, rot and holding-life decay accumulate with bounds and integer settlement.
- **Spread:** show bloom spray reaching hives and neighbours, rot reaching other lots in shared holding, and rejected fruit reaching labour, buyers and cash.
- **Persistence:** prove what survives the next tick, phase and crop-year boundary: failed stand, field history, pathogen pressure, over-held inventory and receivables.
- **Observation:** surface frost, pollination deficit, the harvest deadline, holding temperature and the enabling recovery before irreversible loss.
- **Recovery:** price replant, frost salvage, re-pick, sort, cool-hold correction and feed or compost diversion once, with residual damage kept.
- **Refusal and valuation:** trace produce grade through `settledLotPriceCents` to the ticket for bruised, immature, chilled and over-held lots, including contract fallback.
- **Settlement:** reconcile inventory removal, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk pumpkin field page (vines, fruit set, GDD, frost outlook), the hand-pick work card with crew and deadline, the holding store page with temperature and holding age, the buyer contract card (`processor`, `food_hub`, `direct_csa`), and the sale gate with fallback.
- **Manual:** the planting, hand-harvest, produce-storage and sales tool groups with field and lot pickers - brief.
- **AI cockpit:** the field and holding job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the pumpkin card: fruit set, days to the picking window, frost risk and holding temperature.
2. **Choose** to pollinate, hand-pick, sort, cool, sell or divert, with the contract terms visible.
3. **Confirm** after a preview that shows labour, holding and contract consequences.
4. **See** the fruit lot, its grade and the journal update.
5. **Review** the buyer's decision and the holding clock, then plan the next pick.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Starts the stand; outside the window raises crust and frost risk |
| Set pollination | Field > Pollination | Contract | Raises fruit set; posts cost |
| Hand-pick | Field > Harvest | Field, crew, date | Creates a fruit lot with grade and bruise risk |
| Sort | Holding > Lots | Lot, grade | Separates bruised and immature fruit; posts labour |
| Cool / warm hold | Holding > Store | Lot, target temperature | Keeps fruit in the safe band; below 10 °C starts chilling injury |
| Sell to buyer | Market > Sell | Lot, outlet | Applies contract gates; fallback if refused |
| Divert / compost | Holding > Disposal | Lot, method | Removes an unsaleable lot with a posted cost |

- **Control specifics:** crew size is a bounded stepper (people, default from acres left, capped by available crew) with cost per day and days to finish previewed; holding temperature is a number bounded to the 10 °C floor and the safe band, defaulted in-band; field, lot and buyer are pickers.
- **Bounds, units and defaults:** sort labour is charged per lot with the count shown; the pick date defaults inside the Oct 1-20 window; every field shows its unit (°C, %, lb, $) and the safe band where one exists.

## Screens and panels

- **Field header:** stage, GDD to 1,100 at the 10/32 base, fruit set, frost risk and the Oct 1-20 picking window.
- **Hand-pick card:** crew size, acres left, labour cost and the frost deadline.
- **Holding store page:** temperature, days held, rot and chilling risk; if the catalog's holding life has no live clock in the engine, the page shows "holding life: unavailable from the engine" with the catalog range as a note, not a fake countdown.
- **Buyer contract card:** each outlet, its grade gates and the fallback factor.
- **Sale gate:** grade, bruises, chill injury, price and refusal reasons.
- **History tab:** field and lot events in one chain.
- **Empty state:** "No pumpkin field yet. Plant from the Crops desk; hand-pick starts Oct 1."

## Feedback and consequences

- **Before commitment:** the pick preview shows labour and frost risk; the hold preview shows the safe temperature band; the sale preview shows the contract gate and fallback.
- **After commitment:** a journal line names the outcome ("Held at 7 °C: chilling injury on 18% of the lot") and the lot delta.
- **Warnings:** frost before pick, skipped pick, holding too warm, holding below 10 °C, buyer rejection, rot spreading to a shared lot.
- **Never hide:** a bruise, a chill injury, a fallback price or the absence of a holding clock.
- **Estimates:** projected GDD and holding risk are estimates; the settled ticket is not.
- **Deal before commitment:** the pick dialog shows crew x days x rate, the round cost and cash before → after beside the frost deadline; the hold dialog shows the target temperature against the 10 °C floor; the sale dialog shows each buyer's gate, its price and the fallback factor before Confirm.
- **In-dialog receipt:** the pick, sort, hold and sale dialogs each keep a receipt - fruit picked, grades split, holding change, the buyer ticket with any fallback - and "Do another".

## Progression and unlocks

- **First season:** plant, pollinate, hand-pick one lot and sell it to the processor.
- **Second step:** a chilled lot and a refused load; the fallback price.
- **Later:** multiple buyers, CSA shares, shared holding and the year-boundary field history.

## Failure and recovery

- "Frost before the pick; fruit is injured." -> Salvage now, sort out the injured fruit and expect a lower grade.
- "The crew did not finish; a third of the field is unpicked." -> Extend the crew or accept the loss.
- "Holding at 6 °C: chilling injury is progressing." -> Raise the temperature; the injury already done stays.
- "Warm, wet holding: rot is spreading to the next lot." -> Isolate, sort and cool.
- "The processor refused the load: bruises." -> Sort again or route to a lower outlet at the fallback.
- Every refusal keeps the lot selected and names the next valid outlet.

## Workers and automation

- Hand-picking is a work order with crew size, acres and a per-day cost; a shortage is shown, not hidden.
- The holding store runs as a duty: temperature targets and a missed check appear on the schedule.
- The plan queue can stage pollinate -> hand-pick -> sort -> cool -> sell, with the frost deadline pinned.

## Accessibility and comfort

- Keyboard path: Crops desk -> pumpkin field -> action -> confirm.
- Frost, chill, rot and contract status are icon plus text, never colour alone.
- Numbers in GDD, °C, %, lb and dollars, tabular; holding temperature is always shown with its safe band.
- Reduced motion freezes the vine and fruit animations; sound is opt-in.
- Plain copy for fruit set, chilling injury, bruise grade and contract fallback, with first-use tooltips.
- **Mobile and a11y gates:** the field page, holding store and buyer card fit 360 px without horizontal overflow; the crew stepper and temperature control are 44 px targets; axe reports no serious or critical violations in the hold and sale dialogs; the temperature's accessible name includes its unit and safe band ("Holding temperature, degrees Celsius, safe band 10 to 15").

## Player mental model and learnability

- **Prerequisites:** pumpkins need pollination, hand labour and a cool-but-not-cold store; buyers have contracts.
- **Likely misconception:** "cold storage is always safer." The holding page must show the 10 °C floor and the chilling penalty as clearly as the warm-rot risk.
- **First success:** a full hand-pick crew clearing a field with a good grade.
- **Teaching order:** plant window -> pollination -> hand-pick deadline -> bruise handling -> holding temperature -> buyer gate -> fallback.
- **Safe practice:** Practice mode with a warm hold and a chilled hold side by side, and a buyer who refuses without ending the run.

## Usability risks

- **Pumpkins are treated like grain** - prevention: the UI uses produce language, holding temperature and bruise grades, not moisture and bins; recovery: the lot page explains the produce rules.
- **The holding temperature is invisible** - prevention: the store page pins the temperature and the safe band; recovery: the chill or rot card names the cause.
- **A rejected lot is expected to sell elsewhere at the same price** - prevention: the contract card shows the fallback factor per outlet; recovery: the ticket shows the applied price.
- **A missing holding clock is filled in by the UI** - prevention: unavailable values stay unavailable with the catalog range as a note; recovery: the designer's gap is recorded in the open questions.
- **A warm-hold temperature is read as a settled safe value** - prevention: the store page pins the reading against the safe band and labels the loss an estimate; recovery: the chill or rot card names the cause on the lot.
- **A disabled buyer hides its contract gate** - prevention: the row reads "processor - needs US No.1" while disabled; recovery: the fallback outlet stays enabled with its price.

## Emotional experience and pacing

- **Before:** harvest-festival warmth - this is the fun crop.
- **During:** physical urgency as the crew works against the frost, then the careful work of sorting and cooling.
- **After:** pride at a packed truck, or a sober moment when a load is refused.
- **Peak and ending:** the peak is the loaded truck leaving the field; the ending is the buyer's ticket. Remove cutesiness, keep the harvest weight.

## Juice and feedback moments

- **Hand-pick sweep** (level 2): the picked rows empty behind the crew and the lot fills; reduced motion: final count; sound: soft field chatter, opt-in.
- **Frost injury** (level 2): an amber frost card with the salvage action; reduced motion: static card; sound: one low note, opt-in.
- **Buyer accepts** (level 3): the contract stamp lands on the ticket; reduced motion: final stamp; sound: one warm chime, opt-in.

## Open questions

- Does the catalog's 7-14 day holding life have a live engine consumer, or is it only a label?
- Is the chilling threshold better taught by a penalty or by a pre-pick warning?
- Should CSA shares be one buyer or many small settlements?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hand-pick card shows the Oct 1-20 window, the crew and the frost deadline.
- [ ] Holding temperature and the 10 °C chilling floor are visible at all times.
- [ ] Bruised, immature, chilled and over-held lots earn less at every outlet.
- [ ] A refused lot shows the fallback price and cannot be relabelled into a premium.
- [ ] Any holding-life value the engine does not produce is shown as unavailable, not invented.
- [ ] Crew size is a bounded stepper with a default, a cost preview and the frost deadline beside it.
- [ ] The holding temperature control is bounded at the 10 °C floor and carries the safe band in its label.
- [ ] A buyer that cannot take the lot is disabled with its gate reason in text, and a fallback is selectable.
- [ ] The hold and sale dialogs are 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- Fruit-set, frost injury and produce-grade models are engine calibration.
- Contract gates, fallback factors and specialty prices are catalog and engine truth.
- Settlement, receivables and NAV are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
