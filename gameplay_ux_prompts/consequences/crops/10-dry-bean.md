# Consequence audit: dry bean - gameplay UX prompt

> Adapted from `prompts/consequences/crops/10-dry-bean.md`. Focus: the Guided Farm experience of a fragile specialty pulse - pods that shatter past a deadline, a 22% moisture gate, a dryer that must stay under 35 °C, and Sclerotinia that follows you from last year's sunflower.

## Player fantasy

Dry beans are the crop with a handshake premium and a short fuse: mature pods stand in the field and drop their seed if you are late, and a wet harvest has to be dried gently or the heat damage costs the grade you were paid for. You want to feel that tension - the shatter deadline ticking, the dryer gauge near its limit, the sample grade at the buyer - and you want the recovery to be real work, not a reset.

## Goals

- **Baseline:** show the dry-bean field id, stand stage/GDD, preceding crop and pathogen pressure, harvest and drying work orders, bins and opening NAV.
- **Trigger:** name the reachable omission - late planting, skipped harvest, wet harvest, an overheated dryer, a hot bin or a buyer rejection - and the public action that reaches it.
- **Immediate damage:** show the first persisted stand, disease-pressure, grain-moisture, inventory, work-order or liability change.
- **Delayed degradation:** let pod-shatter loss, moisture gain, shrink, bin spoilage, mycotoxin and sample-grade risk and dock accumulate with bounds and integer settlement.
- **Spread:** show Sclerotinia from a sunflower predecessor, wet lots damaging shared bins, and rejected lots reaching buyers and cash.
- **Persistence:** prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pathogen pressure, hot-bin state, sample-grade lots and receivables.
- **Observation:** surface disease pressure, pod set, harvest moisture, dryer temperature and bin heat before irreversible loss.
- **Recovery:** price re-drying, aeration, reconditioning, re-grading, feed diversion and replant once, with residual damage kept.
- **Refusal and valuation:** trace moisture dock, splits, foreign material and sample grade through every outlet.
- **Settlement:** reconcile inventory, shrink, drying, freight, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk dry-bean field page (stage, pods, moisture, disease), the pod-shatter deadline card, the harvest-moisture card with the 22% severe gate, the dryer control panel with the 35 °C limit, the bin heat page and the buyer gate.
- **Manual:** the planting, spraying, harvest, drying and storage tool groups with field, dryer and bin pickers - brief.
- **AI cockpit:** the field and dryer job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the field card: pod maturity, days to the shatter deadline, moisture and disease pressure.
2. **Choose** to spray, harvest, run the dryer, aerate, recondition or sell.
3. **Confirm** after a preview that shows the shatter risk, the dryer temperature and the expected grade.
4. **See** the lot moisture, heat damage and the journal update.
5. **Review** the buyer's grade decision, then decide whether to recondition or divert.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Starts the stand; late dates push pod fill into frost |
| Fungicide | Field > Protect | Field, product | Lowers Sclerotinia pressure in the window |
| Harvest | Field > Harvest | Field, date | Creates a lot; past the deadline pods have already shattered |
| Run dryer | Bin > Dryer | Lot, air temperature | Lowers moisture; above 35 °C causes heat damage |
| Aerate | Bin > Grain | Lot, hours | Lowers heat risk without adding heat damage |
| Recondition | Bin > Grain | Lot, days | Improves moisture slowly; residual damage stays |
| Sell | Market > Sell | Lot, outlet | Applies splits, foreign material, moisture and DON gates |
| Divert to feed | Market > Sell | Lot, outlet | Removes a sample lot at feed value |

- **Control specifics:** dryer air temperature is a bounded number (°C, hard maximum 35, step 1, default 34) with the heat-damage risk updating as it moves; aeration hours are bounded per day with a default; bin lot, dryer and outlet are pickers.
- **Bounds, units and defaults:** batch size is bounded by the lot and dryer capacity; recondition days are bounded by the safe window; every number shows its unit (°C, h, %, bu, ¢/bu).

## Screens and panels

- **Field header:** stage, GDD to 1,100 at the 10/30 base, stand, pod count, moisture, disease pressure.
- **Shatter card:** the deadline day, pods standing, estimated loss per day past it and a harvest action.
- **Moisture card:** current moisture, the 22% severe-moisture gate and what changes above it.
- **Dryer panel:** the air-temperature dial, the 35 °C maximum, heat-damage risk and the batch plan.
- **Bin heat page:** temperature, spoilage to date and the aeration action.
- **Buyer gate:** splits, foreign material, moisture, sample grade and the fallback outlet.
- **Rotation note:** the sunflower predecessor and its Sclerotinia pressure.
- **Empty state:** "No dry beans yet. Plant from the Crops desk; harvest before the pods shatter."

## Feedback and consequences

- **Before commitment:** the harvest preview shows moisture and shatter; the dryer preview shows the temperature against 35 °C; the sale preview shows each dock.
- **After commitment:** a journal line names the outcome ("Dried at 38 °C: heat damage on 11% of the lot") and the lot delta.
- **Warnings:** shatter deadline, frost risk at pod fill, wet harvest, dryer above 35 °C, bin heating, Sclerotinia pressure, sample-grade risk.
- **Never hide:** a heat-damage discount, a sample-grade refusal, a Sclerotinia loss or a partial reconditioning.
- **Estimates:** projected shatter and drydown are estimates; the settled ticket is not.
- **Deal before commitment:** the dryer dialog shows the batch moisture, the air temperature against 35 °C, hours x fuel cost and cash before → after with the expected moisture drop; the sale dialog itemises splits, foreign material, moisture and DON before Confirm.
- **In-dialog receipt:** the dryer, harvest and sale dialogs keep a receipt - final moisture, heat-damage %, shrink charged, the grade sheet - with "Do another".

## Progression and unlocks

- **First season:** plant, harvest before the deadline, dry below 35 °C and sell one clean lot.
- **Second step:** a skipped harvest and a shatter loss; a hot bin and a sample grade.
- **Later:** three-year rotation planning, food-hub contracts and the year-boundary pathogen memory.

## Failure and recovery

- "The shatter deadline passed; pods are dropping seed." -> Harvest immediately; the dropped seed is lost.
- "Harvested at 24% moisture; the severe gate applies." -> Dry slowly and expect shrink.
- "Drying air is above 35 °C; heat damage is rising." -> Lower the temperature; the damage already done stays.
- "The bin is heating." -> Aerate now; the spoiled share stays lost.
- "Sclerotinia from last year's sunflower is in the field." -> Spray in the window; the grade effect is bounded.
- "The buyer graded this lot sample: mycotoxin suspect." -> Test, then divert or recondition.

## Workers and automation

- Harvest and hauling are work orders with crew and machine queues.
- The dryer is a duty with a batch plan; an over-temperature run is flagged against the operator.
- The plan queue can stage spray -> harvest -> dry -> aerate -> sell and stops at a blocked gate.

## Accessibility and comfort

- Keyboard path: Crops desk -> dry-bean field -> action -> confirm.
- Shatter, moisture, heat damage and DON are icon plus text, never colour alone.
- Numbers in %, °C, bu/ac, lb and ¢/bu, tabular; the dryer limit is always shown with its unit.
- Reduced motion freezes the pod-shatter animation; sound is opt-in.
- Plain copy for Sclerotinia, splits, foreign material and sample grade, with first-use tooltips.
- **Mobile and a11y gates:** the field page, dryer panel and buyer gate fit 360 px without horizontal overflow; the dryer dial is keyboard-adjustable with arrow keys and 44 px targets; axe reports no serious or critical violations with the dryer dialog open; the dial's accessible name carries the unit and maximum ("Dryer air temperature, degrees Celsius, maximum 35").

## Player mental model and learnability

- **Prerequisites:** beans mature in pods that drop seed; drying too hot damages them; some diseases share hosts.
- **Likely misconception:** "harvest is harvest - moisture only matters at sale." The field card must show that the shatter deadline and the harvest moisture both set the grade before the buyer ever sees the lot.
- **First success:** a clean harvest just before the deadline and a dryer run at 34 °C.
- **Teaching order:** planting window -> pod set -> shatter deadline -> harvest moisture -> dryer temperature -> bin heat -> buyer grade.
- **Safe practice:** Practice mode with a shatter event and an overheated dryer, both reversible only at a cost.

## Usability risks

- **The shatter deadline is missed silently** - prevention: the deadline is pinned on the field card from pod set; recovery: the loss is itemised on the lot.
- **The dryer is set too hot** - prevention: the dial has a hard 35 °C maximum with a warning at the edge; recovery: lower it, and the heat-damage discount stays visible.
- **Sclerotinia seems random** - prevention: the rotation note names the sunflower predecessor; recovery: the history shows the pressure chain.
- **A sample lot is shopped to another buyer** - prevention: every outlet reads the same DON and grade truth; recovery: the ticket shows the same result.
- **The 35 °C cap looks like an arbitrary disabled value** - prevention: the dial marks the cap and the heat-damage line says what happens above it; recovery: the receipt shows the damage the over-temperature run caused.
- **An untested DON value reads as zero** - prevention: the buyer gate shows "DON not tested" with the test action; recovery: the grade sheet prints the result once tested.

## Emotional experience and pacing

- **Before:** the specialty-premium promise - this crop is worth the care.
- **During:** deadline pressure at harvest, then the patient, careful dryer watch.
- **After:** relief at a clean grade, or the specific frustration of heat damage you caused.
- **Peak and ending:** the peak is the last pod in the tank before the deadline; the ending is the buyer's grade sheet. Remove panic, keep the precision.

## Juice and feedback moments

- **Shatter tick** (level 2): the pod card marks one pod fallen and the loss estimate rises; reduced motion: static count; sound: a dry pop, opt-in.
- **Dryer at the limit** (level 2): the gauge holds at 35 °C with an amber edge; reduced motion: static gauge; sound: none.
- **Buyer grade sheet** (level 3): each dock lands on the ticket in sequence; reduced motion: final sheet; sound: one paper rustle, opt-in.

## Open questions

- How much Sclerotinia history should be visible before planting?
- Should the dryer be a batch plan or a continuous dial for a student?
- Does a sample-grade refusal teach more than a docked price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The shatter deadline is visible before pod set finishes.
- [ ] The 22% severe-moisture gate is shown at harvest.
- [ ] The dryer's 35 °C limit is enforced and heat damage is itemised.
- [ ] Sclerotinia pressure from the sunflower predecessor is visible.
- [ ] Every outlet consumes the same moisture, splits, foreign-material and DON truth.
- [ ] The dryer temperature is bounded at 35 °C, unit-labelled, defaulted, and its heat-damage risk updates live.
- [ ] Review is blocked with a local message above 35 °C rather than silently clamping the value.
- [ ] An untested DON value reads "not tested", never 0.
- [ ] The dryer receipt shows final moisture, shrink and heat damage together.
- [ ] The dryer panel at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Pod-shatter, Sclerotinia and drying heat-damage models are engine calibration.
- The 35 °C drying limit, moisture gates and grade discounts are catalog and engine truth.
- Settlement, shrink and NAV are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
