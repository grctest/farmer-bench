# Moisture, shrink and drying - gameplay UX prompt

> Adapted from `prompts/sales-prompts/14-moisture-shrink-drying-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the wet-harvest scramble: the combine is running, the grain is too wet to keep, the dryer is busy, and the farmer has to decide between paying to dry it and accepting a wet discount at the elevator.

## Goals

- Make moisture a number the player understands, with a gauge, a safe-storage band and a market band.
- Teach shrink in plain math: wet bushels become fewer dry bushels, and the ticket pays on dry bushels.
- Compare the two real routes side by side: sell wet now versus dry and sell later, each with costs and risks.
- Show dryer capacity and queue honestly: a dryer is a shared machine, and waiting has a spoilage cost.
- Keep the settlement ticket transparent: shrink weight and drying fees as separate lines.
- Warn before a wet lot becomes a hot, moldy lot.

## Where it appears

- **Guided Farm:** a Moisture card on the lot and bin, the Harvest banner's moisture read, a "dry or sell?" suggestion and the Dryer workspace.
- **Manual:** the drying tools, the test-moisture action, the bin management forms and Records → Crops → Grain handling.
- **AI cockpit:** a decision card showing the model reading moisture, estimating drying, and choosing a route with the cost breakdown.

## Core loop

1. **Notice.** "Corn at 22% moisture · above the safe storage band".
2. **Read.** The Moisture card shows the gauge, market and storage bands, the shrink estimate and the spoilage clock.
3. **Compare.** The Dry-or-sell card shows net proceeds for each route, including dryer fuel, queue wait and risk.
4. **Choose.** The player books drying, sends the lot wet to a buyer, or routes it to a bin with aeration.
5. **Confirm.** The action dialog previews the cost, the expected final moisture and the net for each route.
6. **See.** The dryer batch card shows progress and fuel; the settlement ticket shows shrink and drying lines.
7. **Do next.** The player checks the next lot or sets an aeration rule.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Test moisture | Lot card → Test | lot | Moisture reading with time and method |
| Estimate drying | Dryer → Estimate | lot, target moisture | Fuel, time, queue and expected grade |
| Start a drying batch | Dryer → Start | lot, target, priority | Batch queued with ETA |
| Sell wet | Elevator card → Sell | lot, quantity | Preview with shrink and drying deductions |
| Store with aeration | Bin card → Aerate | bin, hours | Temperature and moisture action |
| Set a spoilage alert | Bin card → Alert | moisture or temperature | Inbox/Deadline alert |
| Read grain-handling history | Records → Crops → Handling | date range | Tests, batches, sales and costs |
- **Control specificity:** the drying dialog picks the lot from wet lots (each with moisture and bushels), the target moisture is a bounded number (13-15% safe band, step 0.5, default 15), priority is a plain-word select, and the queue position and ETA sit beside the target before Start - no typed lot id, no free-text unit.

## Screens and panels

- **Moisture card.** A gauge with a numeric value, the safe-storage band, the market band, a status sentence, and the days-to-risk estimate.
- **Dry-or-sell comparison.** Two columns with gross, shrink, drying fee, fuel, queue cost and net; a "break-even moisture" line explains when drying wins.
- **Dryer workspace.** Batch cards with lot, start moisture, target, progress, fuel used, ETA and the queue position; a start/stop control and an operator assignment.
- **Settlement ticket.** Explicit lines: wet bushels, shrink bushels, dry bushels, price, drying fee, other deductions, net.
- **Bin card.** Contents, moisture, temperature, days held, aeration status and spoilage risk.
- **Empty state.** "The dryer is empty. Harvest a wet lot to start a batch."

## Feedback and consequences

- Before commitment: both nets with assumptions, the dryer wait, and the risk of holding wet grain.
- During drying: progress, fuel cost accrual and the projected final weight.
- After: the ticket and a journal line with the chosen route and why it was better or worse in hindsight.
- A hot bin turns red with the clock, the "sell now at a discount" option and the "dry now" option side by side.
- The moisture discount, if shown, must be one number consistent with the ticket; never a second conflicting discount.
- The deal is visible before commitment: the dry-or-sell dialog shows expected dry bushels, fuel cost, queue wait and spoilage avoided for both routes before Review, with every projected figure marked "(estimate)".
- The drying and wet-sale dialogs end in a receipt (final moisture, dry bushels out, fuel used, cost, and the ticket's shrink and drying lines) with "Dry another lot"; the batch card, not a toast, is the running record.

## Progression and unlocks

- First wet harvest: the moisture gauge and the elevator's wet deductions.
- After the first drying: the Dryer workspace and the comparison card.
- After the first storage issue: aeration, spoilage alerts and bin management.
- Later: dryer automation, multi-bin routing and contracts with moisture limits.

## Failure and recovery

- **Dryer busy:** the queue shows the ETA and the option to sell wet or wait, with the cost of each.
- **Too wet for the buyer:** the card says the maximum accepted moisture and the nearest buyer that takes it.
- **Over-dried grain:** a notice that weight was lost unnecessarily, with the target band shown next time.
- **Power outage or dryer fault:** the batch pauses, the lot stays wet, and a repair or redirect action appears.
- **Spoiled lot:** the bin card explains the loss, offers feed diversion or a discounted sale and records the cause.

## Workers and automation

- The dryer needs an operator and fuel; the plan queue shows both.
- A dryer automation can "start when moisture > 18% and the dryer is free", with a rule summary, one confirmation and a log.
- Grain cart and truck time appear when moving lots between field, dryer and elevator.

## Accessibility and comfort

- The gauge always shows its numeric value and a text status; color is secondary.
- Shrink is explained with a worked example ("1,000 bu at 20% → about 940 bu at 15%").
- Tables use headers and a keyboard path.
- Units are labeled (°C, %, bu, $/bu) and a metric toggle exists for moisture display if the setting exists.
- Reduced motion disables the gauge sweep.
- Keyboard path: bin card → Dry → target moisture → Review → receipt; Escape cancels a batch that has not started and focus returns to the bin card.
- At 360 px the two-column dry-or-sell comparison stacks to one column with no horizontal overflow, stepper buttons are 44 px, and axe reports no serious/critical violations with the drying dialog open; the gauge's accessible name is the value plus band ("22%, above safe storage"), not the colour.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a wet lot and knows moisture affects storage.
- **Likely misconception:** wet bushels sell as wet bushels at the same price. The ticket preview must show wet bushels, shrink bushels and dry bushels, and the gauge must separate the storage and market bands.
- **First success:** read a 22% lot, compare drying versus selling wet side by side, and pick a route with the net difference explained.
- **Teaching order:** moisture gauge, storage band, shrink, the dry-or-sell comparison, then the dryer queue and aeration.
- **Safe practice:** the Dry-or-sell card is a preview, a batch can be queued, and the wet-sale route is always available.

## Usability risks

- **Misreading the bands as one target** - prevention: storage and market bands are labelled separately in text; recovery: the comparison card explains the trade-off.
- **Selling wet without seeing the shrink** - prevention: the wet-sale preview itemizes shrink and drying deductions; recovery: the ticket keeps the same moisture number used in the preview.
- **Queueing behind a busy dryer unknowingly** - prevention: the dryer card shows queue position and ETA before starting; recovery: sell wet or wait, each with its cost shown.
- **Two conflicting moisture discounts** - prevention: one discount number consistent with the ticket; recovery: a discrepancy is treated as a defect, not a second line.
- **An untested lot read as dry** - prevention: a lot with no test shows "not tested" and no dry-bushels figure; recovery: the Test action sits on the lot card with its cost and method.
- **A drying projection dressed as settled** - prevention: final moisture and weight carry "(estimate)" and a range until the batch finishes; recovery: the batch card replaces them with measured values and states the difference.

## Emotional experience and pacing

- **Before:** the wet-harvest scramble - pressure and time.
- **During:** a clear cost comparison, not a panic.
- **After:** relief that the grain is safe, or an honest loss if it spoiled.
- **Peak and ending:** the dry-or-sell decision is the peak; the bin card settling at a safe moisture is the ending.

## Juice and feedback moments

- **Moisture gauge** (level 1): the needle and the numeric value move together with the band labels; reduced motion: number only; sound: none.
- **Dryer batch progress** (level 2): the batch card fills with fuel and ETA; reduced motion: static progress text; sound: dryer hum, opt-in.
- **Hot-bin warning** (level 2): the card turns warm amber with a clock and the two options; reduced motion: static clock; sound: none.

## Open questions

- Do students understand shrink before selling, or does the worked example need to be on the first ticket?
- Is waiting for the dryer usually right? The comparison says it depends; is that clear?
- How loud should the spoilage clock be before it becomes nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The wet-versus-dry comparison shows every cost and the break-even moisture.
- [ ] The settlement ticket separates shrink bushels, drying fees and net.
- [ ] A wet lot shows a spoilage clock and a next action.
- [ ] The moisture number shown on the lot matches the one used in the sale preview.
- [ ] The same seed produces the same moisture, dryer capacity and settlement.
- [ ] The dry-or-sell comparison states both nets with their assumptions labelled as estimates before Review, and the receipt repeats the ticket's shrink and drying lines.
- [ ] Moisture is shown in % with the safe and market bands, bushels and °C carry units, the target defaults into the safe band, and every stepper is bounded.
- [ ] A lot with no moisture test reads "not tested", never 0%, and offers the test beside it.
- [ ] At 360 px the comparison stacks to one column with no horizontal overflow, steppers are 44 px, and axe is clean with the drying dialog open.
- [ ] A test names that the moisture on the lot card equals the moisture used in the sale preview.

## Core dependencies (out of scope)

- The harvest-moisture and drydown model, the dryer capacity and fuel economics.
- Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount.
- Elevator shrink and drying fee calculation in settlement.
- Whether drying actually regrades the lot in the engine.
