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

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The wet-versus-dry comparison shows every cost and the break-even moisture.
- [ ] The settlement ticket separates shrink bushels, drying fees and net.
- [ ] A wet lot shows a spoilage clock and a next action.
- [ ] The moisture number shown on the lot matches the one used in the sale preview.
- [ ] The same seed produces the same moisture, dryer capacity and settlement.

## Core dependencies (out of scope)

- The harvest-moisture and drydown model, the dryer capacity and fuel economics.
- Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount.
- Elevator shrink and drying fee calculation in settlement.
- Whether drying actually regrades the lot in the engine.
