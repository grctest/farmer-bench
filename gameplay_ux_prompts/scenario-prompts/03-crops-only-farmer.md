# Strictly crops-only farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/03-crops-only-farmer.md`. Focus: the Guided Farm experience of a cash-crop-only enterprise over a full season.

## Player fantasy

You are a crop farmer, and only a crop farmer. No animals, no bees, no orchard - just soil, seed, weather, machines and the market. You want to feel the year as a chain you can see: the field you chose, the seed you put in it, the rain you could not control, the harvest you fought for, and the price you finally accepted. The fantasy is competence under uncertainty, not button-mashing.

## Goals

- **Plan the year**: choose fields and crops for the season, with rotation, planting window and expected margin visible before committing.
- **Order and stage inputs**: seed, fertilizer, lime and crop protection with delivery dates, cash impact and storage space.
- **Work the ground**: prepare a seedbed, plant within the window, and see the field change after every pass.
- **Tend the crop**: scout, treat, fertilize and irrigate based on what the field reports - not on a checklist.
- **Bring it in**: harvest with moisture, loss and storage risk visible, then dry or store the grain safely.
- **Turn grain into money**: haul to an outlet, read a full sale ticket, and sell spot or on contract with the seasonal picture in view.
- **Learn the shape of a year**: a season recap that shows what each decision cost and earned, so the next year is planned, not gambled.

## Where it appears

- **Guided Farm:** the crop desk (field conditions, harvest readiness, storage, pass planner), the farm board field map, the season wizard (plant -> tend -> harvest -> store -> sell), the grain-sale wizard, the storage desk bin strip, suggestion cards, journal and inbox.
- **Manual:** the crop, machinery, storage and market tool groups with schema-driven forms - brief here.
- **AI cockpit:** a crop view of calls, deltas and rejected codes - brief here.

## Core loop

1. **Notice** the field card: stage, moisture, stress chips, trafficability, any pest or weather flag.
2. **Choose** the operation that answers it: till, plant, spray, fertilize, irrigate, harvest.
3. **Confirm** after a preview of cost, machine, operator, window and expected effect.
4. **See** the field update, the journal line, the cash and inventory delta.
5. **Plan** the next operation, often gated by weather or growth, on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Prep a field | Crop desk > Field > Till | Field, machine, operator | Creates a seedbed work order and shows when it will run |
| Plant | Season wizard > Plant | Field, crop, seed rate | Plants in the window with soil-temp gate and stand factors shown |
| Scout | Crop desk > Scout | Field | Records pest and weed pressure against thresholds |
| Spray | Crop desk > Spray | Field, product, rate | Applies protection with PHI, re-entry and drift checks previewed |
| Fertilize | Crop desk > Fertilize | Field, product, rate | Applies nutrients with a rate recommendation and cost |
| Irrigate | Crop desk > Irrigate | Field, amount | Runs water within rights and equipment capacity |
| Harvest | Crop desk > Harvest | Field, machine, operator | Books the combine, shows moisture and loss before the pass |
| Dry / store | Storage desk > Store | Lot, structure | Moves grain with capacity, moisture and risk readouts |
| Haul and sell | Grain sale wizard | Lot, outlet, quantity | Itemized ticket: base, discounts, fees, net |
| Plant (detail) | Season wizard > Plant | Field picker showing last crop and rotation verdict; crop and variety pickers; seed rate in seeds/ac bounded to the variety's label range with the catalog rate as default; planting window shown as days before/after the optimum | Plants with the soil-temp gate; an out-of-band rate is explained inline and never reaches Review |

## Screens and panels

- **Field card:** crop and stage, GDD progress, soil water and temperature, stress chips (cold, dry, traffic, compaction), rotation history strip with the engine's rotation verdict, stone/weed pass planner, and the next enabling action.
- **Season wizard:** one step per decision - field, crop and variety, seedbed, planting window, insurance deadline - each with a one-line "what this does" hint and a reversible back.
- **Harvest panel:** readiness, moisture against the dry target, expected shrink and drying cost, storage risk, and the combine booking.
- **Bin strip:** each lot with quantity, moisture, grade, holding days and a risk badge; clicking opens the lot passport.
- **Sale ticket:** base price, grade and moisture discounts, fees, net - every line with a source and an estimate/settled marker.
- **Season recap:** net by field and by enterprise, the best and worst decisions, and a plain "what to try next year".
- **Empty state:** "No fields planted. The season wizard starts with one field; you can add more later."

## Feedback and consequences

- **Before commitment:** seed and input cost, machine and operator hours, planting window position, soil-temp gate, expected stand and margin; harvest moisture, shrink and drying cost; sale net per outlet.
- **After commitment:** field change, journal line, cash and inventory delta, and the updated plan queue.
- **Warnings:** frost before flowering, too wet to carry a machine, heat at flowering, pest above threshold, storage heating, moisture above the dry target.
- **Never hide:** a discount, a fee, an estimate versus a settled value, or the reason a sale or pass is refused.
- **The deal is visible before commitment:** the wizard's Review step shows field, crop, acres, seed cost, machinery hours, window position and expected stand; the sale wizard shows base price, each discount and fee, net per outlet and cash after - the same lines the ticket will print.
- **In-dialog receipt:** a planted field or a settled sale ends with a receipt inside the dialog - seal, acres or bushels, cost or net lines, the lesson, and "Do another" - rather than a journal line the player has to find.

## Progression and unlocks

- **New player:** one field, corn, the plant -> harvest -> sell chain taught one step at a time.
- **Mid game:** rotation planning, a second crop, storage and drying, contracts and basis.
- **Later:** precision agronomy, cover crops, multiple fields and enterprises within the crop world.

## Failure and recovery

- "The field is too wet to carry a machine. The next dry window is in 2 days." -> Plan the pass for later.
- "Not enough cash for the seed order. Short by $4,200." -> Adjust quantity or sell a stored lot.
- "Frost is forecast before flowering. Consider a shorter-season variety next year." -> Read the field card.
- "This lot is heating in the bin. Aerate, dry or move it now." -> Open the bin.
- "The elevator will not take this delivery: moisture above the limit." -> Dry first.
- Every rejection stays in the journal with the next valid action and preserved input.

## Workers and automation

- Field work is a work order: the player chooses machine and operator, the queue shows when it runs, and the crew panel shows who is busy.
- The plan queue stages multi-step sequences (plant -> spray -> harvest) and shows what each step waits on.
- Automation (irrigation timers, dryer controller) appears as owned assets with condition and last run - always with a manual alternative.

## Accessibility and comfort

- Full keyboard path: farm map -> field -> crop desk -> wizard -> dialog -> confirm, with focus trapped and restored.
- No color-only stress, risk or premium: each chip has an icon and a word.
- Units always: bu/ac, %, °C, mm, $/bu; tabular figures for money and quantities.
- Charts (GDD, moisture, price) have text summaries and table toggles.
- Reduced motion removes map transitions and count-ups; the numbers are final.
- 8th-grade copy; agronomy terms explained on first use.
- 360 px width is the reference phone: the wizard is one field per step, the bin strip scrolls horizontally inside itself, and the sale ticket wraps its columns instead of forcing page overflow.
- All touch targets are at least 44 px, axe reports no serious or critical violations with the wizard open, and every control's accessible name matches its visible label ("Seed rate", not "rate_seed").

## Player mental model and learnability

- **Prerequisites:** plants need soil, water, light and nutrients; a season has a planting window and a harvest window; grain is sold by quality and weight.
- **Likely misconception:** harvest equals money. It does not - moisture, grade, storage losses, basis and fees all move the net. The sale ticket is the correction, and it must appear early, not at the end.
- **First success:** planting one field and seeing it change stage on the board.
- **Teaching order:** plant -> watch -> scout -> treat -> harvest -> store -> sell. Each step unlocks only after the previous one is understood.
- **Safe practice:** practice mode with a forgiving field; a sale can be previewed and canceled; nothing irreversible without confirm.

## Usability risks

- **The selected field is stale** after a dialog closes - prevention: the desk header always shows the active field id and crop; recovery: reselect from the board with a visible highlight.
- **Rain is read as soil water** - prevention: separate rainfall from the moisture profile on the field card; recovery: the 7-day forecast band.
- **A price is read as net** - prevention: the board shows the base quote with a "before discounts and fees" label; recovery: open the ticket preview.
- **A pass is booked on a field that cannot be worked** - prevention: trafficability is shown before the wizard opens; recovery: the refusal names the weather window.
- **The seed-rate field accepts a rate the variety cannot use** - prevention: bounded input with the label range and a default from the catalog; recovery: an inline message names the allowed band and the cost difference.
- **A bin with no moisture reading reads as dry** - prevention: "not measured" on the bin card, never 0%; recovery: sample the lot before storing or selling it.

## Emotional experience and pacing

- **Before:** hope and planning energy at the start of the year.
- **During:** steady attention through the growing season, with spikes at weather events, pest pressure and the harvest crunch.
- **After:** exhaustion and pride at harvest; satisfaction at the sale; reflection in the recap.
- **Peak and ending:** the first sale ticket is the peak; the season recap is the ending. Remove helplessness: whenever a loss happens, show the cause and the option that remains.

## Juice and feedback moments

- **Planting pass** (level 2): the field tile fills in the crop's color and the stage chip appears; reduced motion: color and chip only; sound: a soft engine pass, opt-in.
- **Frost warning** (level 2): a calm amber card with the affected field and the action; reduced motion: static card; sound: one low note, opt-in.
- **Harvest completion** (level 3): the bin gauge fills to the settled bushels and the field turns to stubble; reduced motion: final numbers; sound: a short combine wind-down, opt-in.
- **First sale ticket** (level 3): the net counts to its final value line by line, then settles; reduced motion: final ticket; sound: a coin settle, opt-in.

## Open questions

- How many fields and crops can a student hold in working memory before the desk should switch to a portfolio view?
- Should the planting window be a hard gate or a warned soft gate?
- Is the sale ticket the best teaching surface for discounts, or should the field card forecast them earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planting shows the window position, soil-temp gate and insurance deadline before committing.
- [ ] A yield loss has a named cause, a magnitude and a suggested response.
- [ ] Harvest previews moisture, shrink, drying cost and storage risk.
- [ ] A badly stored lot visibly loses value and the bin card explains why.
- [ ] The sale ticket itemizes every adjustment with estimate versus settled markers.
- [ ] A flowering spray near hives shows the hazard before confirmation.
- [ ] No raw tool name, JSON or id appears on the crop desk; field, lot and outlet choices are pickers labelled with crop, stage and buyer.
- [ ] Every number (seed rate, fertilizer rate, mm irrigated, moisture, bushels, $/bu) is bounded, unit-labelled and defaulted where safe; a missing reading says "not measured" rather than zero.
- [ ] The sale wizard shows the net and each adjustment before confirm, and every pass or sale ends in an in-dialog receipt.
- [ ] With the sale wizard open: axe is clean for serious/critical violations, the keyboard path reaches every field, and 360 px has no horizontal overflow.
- [ ] A test names the story: a spray inside the PHI is refused with the interval, and a sale with a moisture discount itemizes that discount.

## Core dependencies (out of scope)

- Physiological yield, weather generation, disease pressure and nutrient-uptake curves are engine models; the UI displays their results.
- GDD accumulation, frost dates and hybrid trait values are catalog/engine truth.
- Moisture shrink, drying physics, grade discounts and elevator settlement are engine authority.
