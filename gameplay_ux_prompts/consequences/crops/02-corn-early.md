# Consequence audit: corn (early hybrid) - gameplay UX prompt

> Adapted from `prompts/consequences/crops/02-corn-early.md`. Focus: the Guided Farm experience of paying for a short-season hybrid, spending its frost escape, and living with the lower ceiling and weaker disease rating when the season goes wrong.

## Player fantasy

You pay more per bag for a 95-day hybrid that should beat the first frost, and you want to feel that bet every day: the earlier harvest window, the thinner margin at 195 bu/ac, the 55% disease rating that punishes a wet July. When you plant late and the escape is gone, you should feel the trap close - and when you recover, you should see exactly what the premium bought and what it did not.

## Goals

- **Baseline:** show hybrid identity (95RM), 1,250 GDD, the Sep 5-Oct 15 harvest window, the 195 bu/ac ceiling, the 55% disease rating, the seed premium paid, and the field's frost-pocket exposure.
- **Trigger:** name the omission - planted after May 5 so the escape is spent, a chill or frost before VT, an unmanaged disease event, no harvest by Oct 15, or a damp bin.
- **Immediate damage:** show the first persisted change: stand loss or chill stunt, rising infection pressure, compaction, or a lot that inherits corn's moisture profile.
- **Delayed degradation:** let earlier-window yield loss, frost and crusting, heat and drought, the 55% disease loss, shatter and lodging, and night spoilage accumulate under visible bounds.
- **Spread:** show pressure reaching the neighbouring full-season corn, the shared combine, the bin and the IP corn buyer.
- **Persistence:** prove that stand failure, seedbank, pathogen pressure, a wet lot and the seed premium survive the year boundary.
- **Observation:** surface the lost frost escape, chill risk, disease pressure, drydown forecast or wet bin with the action that still helps.
- **Recovery:** price replant, spray, drying and aeration once, and keep the lower ceiling and residual damage visible.
- **Refusal and valuation:** trace the lot at 460¢/bu through every outlet, including the IP buyer, with sample-grade and off-type refusals.
- **Settlement:** reconcile seed premium, inputs, fuel, drying, inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk hybrid chooser (early corn vs corn side by side: GDD, ceiling, disease rating, seed price, harvest window), the field page with a frost-escape countdown, the disease card, the harvest drydown card and the grain bin page.
- **Manual:** the planting, spraying and harvest tool groups with a hybrid picker - brief.
- **AI cockpit:** the field job view with the hybrid chosen, calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the hybrid card: the escape still available, disease pressure, stage and the days to the Oct 15 harvest edge.
2. **Choose** to plant, spray, harvest or dry, with the full-season alternative shown.
3. **Confirm** after a preview that compares the hybrid's expected outcome with full-season corn.
4. **See** the field and the journal update, including whether the escape was actually spent.
5. **Review** the lot against the ceiling, then decide whether to sell, dry or hold.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Choose hybrid | Crops desk > Plant | Seed SKU | Sets GDD, ceiling, disease rating and seed premium |
| Plant | Field > Plant | Field, date | Starts the 1,250-GDD clock; late dates shrink the escape |
| Scout / spray | Field > Protect | Field, product | Lowers disease and pest pressure; posts cost |
| Harvest | Field > Harvest | Field, header, date | Creates a lot capped at 195 bu/ac with moisture and grade |
| Dry / aerate | Bin > Grain | Lot, target moisture | Posts drying cost and shrink; protects grade |
| Sell IP lot | Market > Sell | Lot, outlet | Applies identity-preserved gates and the 460¢/bu quote |
| Replant | Field > Replant | Field, date | Resets the stand at full seed and field-work cost |

- The hybrid chooser is two comparison cards (early versus full-season) with GDD, ceiling, disease rating, seed price and harvest window; choosing one sets those field values read-only - no GDD, ceiling or rating is ever typed.
- Plant date is bounded to the window with the escape countdown live; spray takes a product picker with its label window; the IP sale takes a lot picker and an outlet picker that shows IP eligibility on each option.
- Replant asks for the date and shows the full seed and field-work cost before commit.

## Screens and panels

- **Hybrid comparison card:** 1,250 vs 1,425 GDD, 195 vs 220 bu/ac, the 55% disease rating, the -4% seed premium and the earlier harvest window.
- **Frost-escape meter:** days of escape left, computed from the plant date against the Apr 15-May 5 optimum; it turns amber when the hybrid no longer beats full-season corn to frost.
- **Field header:** stage, GDD, stand, disease pressure, moisture and the Oct 15 harvest deadline.
- **Disease card:** the 55% rating, current pressure and the labelled spray window.
- **Grain bin page:** lot moisture, heat, mycotoxin risk and days held.
- **Sale gate:** 460¢/bu, IP eligibility, moisture discount and refusal codes.
- **History tab:** the hybrid's whole chain, including the seed premium line.
- **Empty state:** "No early-hybrid field yet. Pick the 95RM seed at the Crops desk; it costs more per bag."

## Feedback and consequences

- **Before commitment:** the plant preview shows the escape left; the hybrid chooser shows the premium against the ceiling; the sale preview shows the IP gate.
- **After commitment:** a journal line names the cause ("Chill at V5 cost 9% of the stand") and the field delta.
- **Warnings:** escape spent, chill or frost risk, disease above the rating, harvest window closing, bin above safe moisture.
- **Never hide:** the lower ceiling, the seed premium, a partial recovery or an IP refusal.
- **Estimates:** the escape countdown and projected yield are estimates; the settled lot is not.
- **Receipt:** the hybrid choice receipt shows the premium paid and the escape at the chosen date; an IP sale receipt shows the premium, the deduction and the identity checks passed; an IP refusal receipt keeps the gate that failed.
- **The deal before commitment:** the chooser shows the premium against the ceiling side by side, and the sale preview shows the IP price against the spot price and cash after.
- **Missing is not zero:** a bin without a moisture reading says "not measured", and an unscouted field says "not observed", never healthy.

## Progression and unlocks

- **First season:** choose the hybrid, plant in the early optimum and harvest once inside the window.
- **Second step:** a frost that hits full-season corn but not the hybrid, and a disease year that hits the hybrid harder.
- **Later:** IP contracts, contract fallback and the year-boundary carry-over of pathogen pressure.

## Failure and recovery

- "The early window is gone; the hybrid no longer beats frost." -> Replant full-season or keep the hybrid and accept the risk.
- "Chill at V5 stunted the stand." -> Scout, then decide whether to replant.
- "Disease pressure is above the 55% rating." -> Spray inside the label window.
- "The IP buyer refused this lot: off-type grain." -> Route it to the spot outlet, or dry and re-test.
- "The bin is heating." -> Aerate or dry; the spoiled share stays lost.
- Every refusal keeps the lot selected and names the next valid outlet.

## Workers and automation

- The planting and harvest orders show the hybrid, the crew and the machine queue.
- The plan queue can stage choose -> plant -> scout -> harvest -> dry, and shows where it stopped.
- A skipped aeration duty appears as a missed task with the bin it affected.

## Accessibility and comfort

- Keyboard path: Crops desk -> hybrid chooser -> field -> action -> confirm.
- The escape meter, disease rating and IP status are icon plus text, never colour alone.
- Numbers in bu/ac, GDD, %, ¢/bu and dollars, tabular; estimate style differs from settled values.
- Reduced motion stops the escape countdown animation; sound is opt-in.
- Plain copy for chill, VT, IP and off-type, explained on first use.
- At 360 px the two hybrid cards stack while keeping their comparison labels; the escape meter carries days as text, not only an amber bar; plant and sell are 44 px targets.
- Axe clean on the chooser with the hybrid dialog open; each card's accessible name matches its visible GDD, ceiling and rating.

## Player mental model and learnability

- **Prerequisites:** shorter-season crops escape frost but yield less; a lower ceiling and weaker disease rating are real trade-offs.
- **Likely misconception:** "early hybrid means planting date is optional." The escape meter must show that a late planting gives the advantage away.
- **First success:** harvesting before the first frost while full-season corn is still green.
- **Teaching order:** hybrid choice -> plant date and escape -> chill and frost -> disease -> harvest window -> IP sale -> year-boundary pressure.
- **Safe practice:** Practice mode with both hybrids side by side under the same weather seed.

## Usability risks

- **The hybrid is treated as strictly better than corn** - prevention: the chooser shows the lower ceiling, the 55% disease rating and the premium; recovery: the comparison card keeps all three visible.
- **The escape is spent without a warning** - prevention: the meter turns amber before the optimum closes; recovery: the field card names the remaining options.
- **The IP refusal looks arbitrary** - prevention: the sale gate lists the identity gates and the release action; recovery: the lot history shows the cause.
- **The 195 ceiling is read as a forecast** - prevention: the ceiling is labelled a cap, not an estimate; recovery: the settled harvest replaces it.
- **The hybrid is chosen for its ceiling without the disease rating** - prevention: the chooser shows ceiling, rating and premium in one row per card; recovery: the comparison stays reachable from the field page.
- **The escape is spent silently after a late planting** - prevention: the meter says "escape spent" in words before the plant commits; recovery: replant full-season with the cost shown.

## Emotional experience and pacing

- **Before:** a gambler's confidence - the premium should pay for itself.
- **During:** attention to the escape meter and the disease card.
- **After:** either vindication or the specific ache of a bet that did not pay.
- **Peak and ending:** the peak is the frost that spares the hybrid while it takes the neighbour's corn; the ending is the year-boundary pathogen review. Remove smugness, keep the lesson.

## Juice and feedback moments

- **Escape meter closes** (level 2): the meter slides to amber with the days counting down; reduced motion: static amber meter; sound: none.
- **Frost passes over** (level 3): the field card shows the neighbour frosted and the hybrid standing; reduced motion: static comparison; sound: a soft wind, opt-in.
- **IP lot settles** (level 3): the ticket shows the premium and the deductions separately; reduced motion: final ticket; sound: one clean chime, opt-in.

## Open questions

- Should the hybrid comparison be a permanent card or only a planting-time dialog?
- How harsh should the 55% disease rating feel before students stop choosing the hybrid?
- Does the IP premium teach identity preservation better than the refusal does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hybrid chooser shows the 195 bu/ac ceiling, the 55% disease rating and the seed premium beside full-season corn.
- [ ] The frost-escape meter shows when the hybrid's advantage is spent.
- [ ] A chill or disease event names the cause and the remaining action.
- [ ] An IP refusal consumes the same identity truth at every outlet.
- [ ] The seed premium and the lower ceiling survive the year boundary.
- [ ] The hybrid chooser shows GDD, ceiling, disease rating, seed price and harvest window for both hybrids, and the field values are read-only after the choice.
- [ ] The plant preview shows the escape left (or "escape spent") before commit, and the date is bounded to the window.
- [ ] The IP sale preview shows the IP and spot price and the identity gates; a refusal receipt names the failed gate.
- [ ] The chooser at 360 px has no horizontal overflow and 44 px targets.
- [ ] Axe reports no serious/critical violations with the hybrid chooser and the sale dialogs open.

## Core dependencies (out of scope)

- The hybrid's GDD, disease rating, ceiling and alias targets are catalog and engine truth; the UI displays them.
- The calibrated planting window and frost model are engine calibration.
- IP settlement and contract fallback are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
