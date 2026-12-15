# Consequence audit: corn - gameplay UX prompt

> Adapted from `prompts/consequences/crops/01-corn.md`. Focus: the Guided Farm experience of a corn field that is planted late, stressed at tassel, left standing past the harvest window, or binned wet - and of the honest, bounded recovery that follows.

## Player fantasy

You planted 33,500 seeds an acre and the field is your year: green rows at V6, tassels at R1, dry ears in October. You want to feel each omission land - a frost on a late stand, a dry week at silking, a bin that heats because you skipped aeration - and then you want the comeback to cost real money and leave a real mark. Nothing heals for free; a good season is one you can still explain in December.

## Goals

- **Baseline:** keep field id, stand GDD and stage, plant date against the Apr 25-May 20 optimum, soil moisture, compaction, weed seedbank, N sufficiency, seed and fertiliser stock, queued work and opening NAV in one place.
- **Trigger:** name the omission in the player's words - planted past the window, frost at V6-VT, no spray at high leaf wetness, no harvest by Nov 10, or a wet lot binned warm.
- **Immediate damage:** show the first persisted change: a failed or thinned stand, infection pressure, compacted ground, or a harvested lot with moisture, grade and dockage.
- **Delayed degradation:** let planting-date loss, frost, crusting, hail and green-snap loss, water and nitrogen stress at tassel, shatter and lodging, and wet-holding shrink accumulate under visible bounds - never a single silent cliff.
- **Spread:** show pressure moving to the next field, the shared combine and crew, the common bin, the buyer and next year's continuous-corn penalty.
- **Persistence:** prove that a thin stand, compaction, weed seedbank, pathogen pressure, a wet lot and a receivable all survive the year boundary.
- **Observation:** surface cause, severity, field and lot ids, deadline and the enabling action while the loss is still reversible.
- **Recovery:** price replant, spray, drying, aeration and disposal honestly, charge them once, and keep the residual damage on the record.
- **Refusal and valuation:** make every outlet consume the same grade, moisture and mycotoxin truth, including contract fallback.
- **Settlement:** reconcile seed, fuel, drying, inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk corn field page (stage ribbon V6-VT-R1-R6, stand, moisture, N, weed pressure), the planting-window card with frost risk, the tassel stress card, the harvest drydown card, the grain bin page with moisture and heat, and the sale gate at every buyer.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field and bin pickers - brief.
- **AI cockpit:** the field job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the field card: stage, GDD, soil moisture, N, weed pressure and any amber warning.
2. **Choose** the next verb - plant, spray, irrigate, harvest, dry, sell - with the alternatives and their cost visible.
3. **Confirm** after a preview that names the cost, the expected effect and the risk band.
4. **See** the result: stand and stage update, the journal line names the cause, the warning clears or deepens.
5. **Review** the lot and the ledger, then plan the next operation or the next season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant / replant | Field > Plant | Hybrid, acres, date | Debits seed at 33,500 seeds/ac; sets stand and planting-date factor |
| Scout / spray | Field > Protect | Field, product | Lowers pest and disease pressure; posts cost and label window |
| Irrigate / side-dress N | Field > Inputs | Field, amount | Raises soil water or N sufficiency; posts fuel and fertiliser cost |
| Harvest | Field > Harvest | Field, header, date | Creates a lot with moisture, grade and combine loss |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers moisture; posts drying cost and shrink |
| Mix / turn bins | Bin > Grain | Source, destination lot | Blends wet and dry grain; changes spoilage exposure |
| Sell / contract | Market > Sell | Lot, outlet | Quotes from grade, moisture and mycotoxin; gates enforced |
| Dispose / feed | Bin > Disposal | Lot, method | Removes unsaleable grain with a posted liability |

- Planting takes a hybrid picker (not a seed id), a field picker, acres bounded by the field and a date bounded to the open window with the optimum marked; the preview shows the date factor, the frost band and the seed debit.
- Spray takes a product picker with its label window and target pressure; side-dress N is a lb/ac amount bounded and defaulted to the deficit against the 148 reference; irrigation is bounded by water and fuel.
- Harvest takes field, header picker and a date inside Sep 20-Nov 10; drying target moisture is bounded and defaults to the safe-storage line; bin blending uses lot pickers, never lot ids.

## Screens and panels

- **Field header:** crop, stage, GDD to the 1,425 total, stand fraction near 0.955, soil moisture, N sufficiency, weed pressure, compaction.
- **Planting card:** the Apr 15-Jun 5 window, the Apr 25-May 20 optimum, the soil-temperature gate and frost outlook; a late date shows the projected yield factor as an estimate.
- **Tassel card:** water-stress band at R1 with the Ky diagnostic, the N top-dress action and a heat note against the 30 °C ceiling.
- **Harvest card:** estimated moisture, shatter and lodging risk, the Sep 20-Nov 10 window and the required harvest horizon.
- **Grain bin page:** lot moisture, safe-storage line, mycotoxin risk index, heat risk, days held and spoilage to date.
- **Sale gate:** price at 460¢/bu, grade, moisture discount, refusal codes and the enabling release action.
- **History tab:** every event with its cause and magnitude, so a player can reconstruct the season.
- **Empty state:** "No corn field yet. Plant corn from the Crops desk; you need seed and a prepared field."

## Feedback and consequences

- **Before commitment:** the planting preview shows the date factor and frost risk; the spray preview shows the target pressure and the label window; the sale preview shows the discount and any refusal.
- **After commitment:** a journal line in plain language ("Frost at VT thinned the stand by 18%"), the field delta and the updated warning list.
- **Warnings:** frost at a late stand, N below target, water stress at tassel, disease pressure rising, harvest window closing, bin above safe moisture, mycotoxin risk.
- **Never hide:** a downward-adjusted stand, a compounding bin loss, a refused lot, or the fact that a recovery was partial.
- **Estimates:** projected yield, drydown date and moisture are labelled estimates; settled bushels, grade and cash are not.
- **Receipt:** plant, spray, harvest and dry each end on a receipt with the delta (stand, pressure, bushels, moisture points removed) and the cost; a refused lot receipt keeps the moisture or mycotoxin reason and the next valid outlet.
- **The deal before commitment:** the planting preview shows the date factor and frost band; the sale preview shows bushels × price, the moisture discount, dockage and cash after; the bin card shows the drying cost before the dry runs.
- **Missing is not zero:** a bin without a moisture or test reading says "not measured" or "not tested", never dry or clean.

## Progression and unlocks

- **First season:** plant in the window, scout once, harvest one field, dry it and sell one lot.
- **Second step:** frost and water stress at tassel; the first wet bin and the first refusal.
- **Later:** continuous-corn rotation penalty, multi-bin blending, contract delivery and the year-boundary carry-over of weed and pathogen pressure.

## Failure and recovery

- "The stand was frosted at V6. Replant now or accept the thinner stand." -> Replant, with seed and field-work cost.
- "Water stress at tassel; silking is behind." -> Irrigate if water and fuel allow.
- "Nitrogen is short of the 148 lb/ac reference." -> Side-dress, accepting the late-application loss.
- "The bin is above safe moisture and heating." -> Dry or aerate now; the spoiled share stays lost.
- "Mycotoxin risk is high; the elevator may refuse this lot." -> Test, then dry, blend or route to a permitted outlet.
- "The buyer refused the lot: moisture above the limit." -> See the discount, or dry and retry.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Field work is a work order: plant, spray, harvest and haul show the assigned crew, machine and queue position.
- Bin work is a duty: aeration and drying run on a schedule, and a skipped duty appears as a missed task, not silence.
- The plan queue can stage a sequence - scout -> spray -> harvest -> dry - and shows where it stopped and why.

## Accessibility and comfort

- Keyboard path: Crops desk -> field -> tab -> action -> confirm.
- Stage, stress, frost and mycotoxin are icon plus text, never colour alone.
- Numbers carry units (bu/ac, %, lb/ac, ¢/bu, bu) in tabular figures; estimates are visually distinct from settled values.
- Reduced motion freezes the stage ribbon and gauge animations; sound is opt-in and never the only channel.
- Plain-language copy for tassel, silking, shatter, lodging and mycotoxin, with a first-use tooltip.
- At 360 px the stage ribbon and the bin table stack without horizontal scroll; estimates carry a text label, not only a dotted style; plant and harvest are 44 px targets.
- Axe clean on the field page with the planting and sale dialogs open; the "Sell lot" name includes the bushels it will sell.

## Player mental model and learnability

- **Prerequisites:** corn needs heat, water, nitrogen and a harvest before frost; grain above safe moisture spoils.
- **Likely misconception:** "a green field is a healthy field." The field card must separate canopy colour from stand, water and N stress so the student sees the invisible limits.
- **First success:** planting inside the optimum window and watching the stand come up clean.
- **Teaching order:** plant window -> scout and spray -> tassel water and N -> harvest moisture -> drying and storage -> sale and refusal -> continuous-corn legacy.
- **Safe practice:** Practice mode with a fixed seed; planting and spraying are previewed, and a bad lot can be fed or disposed of instead of sold.

## Usability risks

- **A late planting looks fine until frost** - prevention: the planting card shows the date factor and the frost band before commit; recovery: replant or accept, with both costs shown.
- **Wet grain is binned as if dry** - prevention: the bin entry check reads safe-storage moisture and shows the gap; recovery: dry or aerate, and keep the spoiled share visible.
- **A mycotoxin refusal is read as a UI bug** - prevention: the sale gate names the test, the threshold and the release path; recovery: the history tab shows the lot's whole chain.
- **A projected yield is trusted as final** - prevention: estimates carry a label and a distinct style; recovery: the settled harvest value replaces it with a visible "settled" stamp.
- **A date past the optimum is accepted without a visible cost** - prevention: the date control marks the optimum and shows the date factor at the chosen date; recovery: the preview prices the loss and replant stays an option.
- **A bin at unknown moisture is treated as dry** - prevention: "not measured" is distinct from a low reading and the bin entry check blocks without one; recovery: measure, then dry or aerate.

## Emotional experience and pacing

- **Before:** ownership and quiet optimism - the field is an investment.
- **During:** attention at tassel and harvest, with a knot when the forecast turns.
- **After:** relief for a clean lot, sober acceptance for a discounted one.
- **Peak and ending:** the peak is the first sight of the settled harvest ticket; the ending is the December bin review. Remove shame without removing weight - the UI teaches, it does not scold.

## Juice and feedback moments

- **Stand emerges** (level 2): rows fill in over a beat with the stand fraction counting to the settled value; reduced motion: final rows; sound: soft rustle, opt-in.
- **Harvest ticket settles** (level 3): bushels, moisture discount and grade land on one ticket; reduced motion: final ticket; sound: a short mechanical thrum, opt-in.
- **Bin heat warning** (level 2): a calm amber card with the moisture gap and the aeration action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the yield-factor math should a student see before it becomes a spreadsheet?
- Should a refused lot stay in the bin view or move to a dedicated problem-lot queue?
- Does the continuous-corn penalty teach rotation better as a next-season forecast or as a settled bill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A late planting shows frost risk and the date factor before commit.
- [ ] Water and N stress at tassel are visible before yield is lost.
- [ ] A wet lot shows moisture, heat and spoilage before the sale, not only after.
- [ ] Every outlet consumes the same grade, moisture and mycotoxin truth.
- [ ] A recovery is charged once and leaves residual damage on the record.
- [ ] Weed seedbank, compaction and the continuous-corn penalty survive the year boundary.
- [ ] Hybrid, field, header, lot and outlet are pickers; no seed SKU, lot id or outlet id is typed or shown as a label.
- [ ] Plant date is bounded to the window with the optimum marked and the date factor shown before commit.
- [ ] Drying target moisture is bounded and defaults to the safe-storage line; the drying receipt shows the points removed and the shrink.
- [ ] The sale preview shows bushels, price, moisture discount, dockage and cash after; estimates are labelled and settled values stamped.
- [ ] The field page and bin table at 360 px have no horizontal overflow; axe is serious/critical clean with the planting and sale dialogs open.

## Core dependencies (out of scope)

- The GDD, stress, frost and disease models are engine calibration; the UI displays them and never recomputes them.
- Moisture discounts, grade bands and mycotoxin thresholds are catalog and engine truth.
- Settlement, bin spoilage and NAV are engine settlement; the UI reconciles the ticket but never mints a price.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
