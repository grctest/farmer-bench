# Milk components and SCC - gameplay UX prompt

> Adapted from `prompts/sales-prompts/18-milk-components-scc-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a dairy farmer reading the milk check: butterfat and protein are the pay, the somatic cell count is the penalty, and a warm bulk tank can turn a whole pickup into a loss.

## Goals

- Make the milk check legible: volume, butterfat, protein, other solids, SCC tier, grade and the final price per hundredweight.
- Teach SCC as a herd-health signal with a price consequence, not a random tax.
- Make the cold chain tangible: bulk tank temperature, hours out of range and the spoilage share that follows.
- Show the daily levers: milking hygiene, cow comfort, cooling, vet calls and culling.
- Compare the two real outlets: sell raw milk to the buyer versus make a storable block product.
- Keep every deduction on the statement, and never let a spoiled load silently pay full price.

## Where it appears

- **Guided Farm:** a Dairy desk card, the Bulk tank card in Holdings, the morning Milk check preview and the cold-chain alert in the journal.
- **Manual:** the milking and bulk-tank forms, the vet and herd-health actions, the milk sale and block production forms and Records → Livestock → Milk.
- **AI cockpit:** a decision card showing the model reading components, SCC and temperature, then choosing to sell, make block, dump or call the vet.

## Core loop

1. **Notice.** "Bulk tank 6.4 °C · 2h above range" or "SCC 340k · penalty tier".
2. **Read.** The Milk check preview shows each component, the SCC tier, the grade multiplier and the price per cwt.
3. **Decide.** The player can fix cooling, treat or cull a cow, sell now, make block or dump a spoiled load.
4. **Confirm.** The action dialog previews the milk price, the block value, the dump loss and the herd-health cost.
5. **See.** The milk check statement with each line, and a journal entry for a cold-chain break or SCC change.
6. **Do next.** The player sets a cooling alert and schedules the next pickup.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the tank | Holdings → Bulk tank | none | Volume, temperature, hours in range, grade |
| Preview the check | Dairy desk → Milk check | pickup day | Components, SCC tier, price per cwt |
| Sell milk | Dairy desk → Sell | volume, buyer | Statement with component lines |
| Make block | Dairy desk → Make block | milk volume, facility | Block inventory and value |
| Dump a load | Tank card → Dump | volume, reason | Loss recorded, tank reset |
| Treat or cull | Herd card → Health | animal, action | SCC trend and cost |
| Fix cooling | Tank card → Repair/Cool | target temp | Temperature improves, cost shown |
| Read history | Records → Livestock → Milk | date range | Checks, SCC, temperature events |
- **Control specificity:** Sell picks the buyer and the volume is a bounded stepper (default: the tank's contents, max what the tank holds) with gal and lb beside it; every component and SCC line is read-only from the lab, never a typed number; Dump takes a reason from a select and shows the loss before confirm.

## Screens and panels

- **Bulk tank card.** Volume, temperature gauge with the safe band, hours out of range, grade, and a "sell" or "dump" action.
- **Milk check preview.** A build-up: pounds of milk × base price, butterfat +/-, protein +/-, other solids, SCC adjustment, grade multiplier, hauling, net per cwt and total.
- **SCC trend.** A simple chart with tier bands and the herd events that moved it.
- **Cold-chain alert.** A timeline of temperature excursions with the estimated spoilage share and the next action.
- **Herd health card.** Cows with high SCC, a treatment option, a cull option and the expected price effect.
- **Milk versus block.** Two columns: immediate milk value versus block value after processing time and fees.
- **Buyer card.** Co-op or processor, standing, pickup schedule and contract terms.
- **Empty state.** "No milk in the tank. Milk the herd or check the milking schedule."

## Feedback and consequences

- Before the sale: the full price build-up and what a different SCC tier or grade would pay.
- After the sale: the statement and a note on which component or penalty moved.
- A cold-chain break posts an immediate alert with the spoilage estimate and the two options (dump or sell at a discount).
- SCC changes are attributed to events: "SCC rose after 3 cows showed mastitis".
- The block route shows processing time, fees, and the storage risk before the player commits.
- The deal is visible before commitment: the full check build-up (pounds × base, fat, protein, other solids, SCC adjustment, grade, hauling, net per cwt) is shown before Sell - the statement after pickup is never a surprise.
- Sell, Make block and Dump each end in a receipt that keeps the statement lines, the spoilage share (or "no spoilage") and the net, with "Sell another pickup"; the cold-chain alert's receipt names the hours out of range that caused the estimate.

## Progression and unlocks

- First dairy day: the tank and the pickup.
- After the first check: component lines and the SCC tier.
- After the first cold-chain event: cooling repairs and spoilage estimates.
- After the first block batch: the milk-versus-block comparison.
- Later: premium contracts, component-based breeding (if in scope), and cheese or other products.

## Failure and recovery

- **Cold-chain break:** dump or sell at a discount, with the loss itemized and the cause noted.
- **SCC too high:** the buyer's rejection letter, the vet action and the cull option.
- **Buyer refuses the load:** alternate buyers and the dump cost are shown.
- **Tank overflow:** a warning before milking with "sell now" or "expand storage".
- **Power outage:** a cooling failure incident with a repair action and a time estimate.

## Workers and automation

- Milking and hauling consume crew time; the plan queue shows the pickup window.
- Automation can "alert if tank > 4 °C for 1h" or "start the backup cooler", with a rule summary and a log.
- The vet can be booked as a service with a lead time and a cost.

## Accessibility and comfort

- The temperature gauge has a numeric value and a text status.
- Components always show units (%, lb, $/cwt) and the same precision.
- SCC tiers are words plus numbers, not a color band alone.
- The statement is a real table with headers and a keyboard path.
- Reduced motion disables gauge animation.
- Keyboard path: tank card → Milk check → Sell → Review → receipt; Escape guards an unsaved dump reason and returns focus to the tank card.
- At 360 px the statement table stacks into labelled rows with no horizontal overflow, controls are 44 px, and axe reports no serious/critical violations with the sell dialog open; the SCC tier is announced as "Tier 2, 340 thousand cells", not "340k".

## Player mental model and learnability

- **Prerequisites:** the student milks a herd and knows milk goes to a bulk tank.
- **Likely misconception:** volume alone sets the price, or the milk is fine if it looks fine. The check preview must itemize components and SCC, and the tank card must show temperature and hours out of range.
- **First success:** read a milk check preview line by line, then fix a cooling excursion before pickup and watch the spoilage estimate drop.
- **Teaching order:** tank and pickup, the check build-up, SCC tier, cold-chain alert, then milk versus block.
- **Safe practice:** the check preview is read-only, and a dump decision shows the loss before confirmation.

## Usability risks

- **Letting the tank warm past the safe band** - prevention: the tank card shows temperature, hours out of range and the grade effect; recovery: repair or cool, or choose dump versus discounted sale with the loss itemized.
- **Reading SCC as a random tax** - prevention: the SCC trend ties tiers to herd events; recovery: treat or cull from the herd card with the expected price effect.
- **Assuming a spoiled load still pays** - prevention: the cold-chain alert posts the spoilage share immediately; recovery: the statement cannot pay full price for a spoiled load - the deduction line appears.
- **A component with no test read as zero** - prevention: the line reads "not tested" and the check is marked provisional; recovery: a retest action sits on the line and the provisional price is labelled.
- **A disabled Sell with an invisible reason** - prevention: a load over SCC or temperature limits shows the limit and the value in text; recovery: the dialog offers the discounted-buyer and dump routes with the loss on each.

## Emotional experience and pacing

- **Before:** the morning routine - tank, cows, pickup.
- **During:** attentiveness; the cold chain is a real-world worry made legible.
- **After:** relief at a clean check, or a clear loss with a cause.
- **Peak and ending:** the milk check preview is the peak; the statement after pickup is the ending.

## Juice and feedback moments

- **Tank gauge** (level 1): temperature with the safe band and the numeric value; reduced motion: number only; sound: none.
- **Cold-chain alert** (level 2): the timeline shows the excursion and the spoilage share with two actions; reduced motion: static alert; sound: one soft alarm, opt-in.
- **Milk check settled** (level 2): the statement lines reveal in order to the net; reduced motion: full statement; sound: none.

## Open questions

- Do students connect SCC to mastitis without a named cow event?
- Is making block ever the right call in the first dairy year?
- How much tank detail is useful before it becomes a dashboard?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The milk check preview itemizes components, SCC, grade, hauling and net.
- [ ] A cold-chain break shows the spoilage estimate before the player sells or dumps.
- [ ] SCC changes show a cause and a trend, not just a number.
- [ ] Milk and block are both presented as saleable routes with their costs.
- [ ] A spoiled load cannot silently pay full price.
- [ ] The same seed produces the same components, SCC and settlement.
- [ ] The check preview and the statement show the same lines in the same order; a component with no test reads "not tested", never 0.
- [ ] Volume and money fields are bounded, unit-labelled (°C, lb, cwt, $/cwt), and the volume defaults to the tank's actual contents.
- [ ] Sell, block and dump end in a receipt with the spoilage share (or "no spoilage") and the net; none closes on confirm.
- [ ] At 360 px the statement stacks with no horizontal overflow, controls are 44 px, and axe is clean with the sell dialog open.
- [ ] A test names that a spoiled load cannot settle at full price.

## Core dependencies (out of scope)

- The component pricing, grade multiplier and SCC price adjustment reaching the live sale.
- The spoilage share from cold-chain breaks and whether it reduces settled cash.
- Herd-health and milk-production models that set components and SCC.
- Block processing economics and storage.
