# Stored quality aging - gameplay UX prompt

> Adapted from `prompts/sales-prompts/17-stored-quality-aging-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the quiet pressure of a full bin: grain is money, but every week it sits the quality slips, and the farmer has to choose between waiting for a better price and keeping what was grown worth selling.

## Goals

- Make stored quality a living value: grade, moisture, temperature and days held on every bin card.
- Show degradation over time as a clear trend, not a surprise at sale.
- Teach the trade between price waiting and quality loss: hold for the market, dry or sell to protect value.
- Show drying as a recovery tool with a cost, and its limits.
- Give the player a "sell now versus hold" projector with the quality loss included.
- Keep the nightly change visible and attributable: what declined, by how much, and why.

## Where it appears

- **Guided Farm:** a Storage card on the HUD, bin cards in Holdings, a nightly journal line and a "quality slipping" suggestion.
- **Manual:** the storage and drying forms, the bin list and Records → Storage → Quality history.
- **AI cockpit:** a decision card showing the model reading the decline, choosing to dry or sell, and the realized price in replay.

## Core loop

1. **Notice.** "Bin 2 corn · 46 days held · Grade 2 → Grade 3 · est. value −$380".
2. **Read.** The bin card shows the trend line, moisture, temperature, days held and the projected grade in 7 and 30 days.
3. **Compare.** The Sell-or-hold projector shows net if sold today versus expected net later, including further quality loss and storage cost.
4. **Choose.** Sell, dry, aerate or move to a better bin.
5. **Confirm.** The action dialog previews cost, resulting grade and net.
6. **See.** The updated bin card and, on sale, the settlement ticket with the regraded value.
7. **Do next.** The player sets a quality alert or a sell rule.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a bin | Holdings → Bin card | bin | Contents, quality, days held, trend |
| Project quality | Bin card → Trend | days ahead | Expected grade and value |
| Sell from a bin | Bin card → Sell | lot, quantity, buyer | Preview and ticket |
| Dry a bin | Bin card → Dry | target moisture, hours | Cost, expected grade recovery |
| Aerate | Bin card → Aerate | hours | Temperature and moisture change |
| Set a quality alert | Bin card → Alert | grade or moisture trigger | Inbox/Deadline alert |
| Read quality history | Records → Storage → Quality | bin, date range | Nightly values and events |
- **Control specificity:** the projector's horizon is a bounded stepper (1-90 days, default 30) while the price drift and storage rate are read-only assumptions the player can inspect but not type over; bin, buyer and drying target are pickers or bounded numbers with units (°C, %, bu), never free-text ids.

## Screens and panels

- **Storage overview.** Bin cards with crop, bushels, grade, moisture, temperature, days held, risk pill and estimated value.
- **Bin detail.** A quality-over-time chart with the grade steps marked, a projection band, and the actions.
- **Sell-or-hold projector.** "Sell today: $X" versus "Hold 30 days: $Y expected (price drift +$A, quality loss −$B, storage −$C)". Always labeled as an estimate.
- **Drying card.** Target moisture, fuel estimate, expected grade recovery, dryer queue and cost.
- **Nightly journal line.** "Bin 2: moisture +0.2%, grade held, value −$40".
- **Empty state.** "No stored grain. Harvest fills a bin, or buy storage."

## Feedback and consequences

- Each night the change is posted with a cause (days held, moisture, temperature).
- Before selling: the regraded value, not the harvest grade, is used in the preview.
- Before drying: the cost and the expected recovery, with a break-even line.
- After: the ticket shows the grade applied and the difference from the original grade.
- A hot or wet bin raises a red-flag card with a clock and emergency actions.
- The deal is visible before commitment: Sell and Dry show the regraded value, the cost and the net - the same grade the ticket will apply - and the hold projection is stamped "estimate" in the same block, not in a footnote.
- The Sell, Dry and Aerate dialogs end in a receipt (grade before → after, value change, cost) that matches the nightly journal line it will produce, with "Do another bin"; nothing settles silently into the journal.

## Progression and unlocks

- First storage: one bin and a simple days-held counter.
- After the first week stored: the trend and the nightly journal.
- After the first grade drop: drying and the sell-or-hold projector.
- Later: multiple bins, aeration automation and quality-based contracts.

## Failure and recovery

- **Quality dropped below the contract band:** the contract card explains the penalty before delivery and offers another channel.
- **Bin heating:** the emergency card shows aerate, dry and sell-now side by side with costs.
- **Dryer busy:** queue ETA and the sell-now option.
- **Sold at a loss after spoilage:** the ticket attributes the loss to days held, moisture and grade, without scolding.
- **Alert ignored:** the alert stays in the Inbox and the bin card keeps the risk badge.

## Workers and automation

- Bin checks and drying consume worker time; the plan queue shows them.
- Automation can "aerate when temperature > 18 °C" or "sell if grade drops to 3", with a rule summary, one confirmation and a log.
- A grain-handling crew can run the dryer and haul the load.

## Accessibility and comfort

- The trend chart has a text summary and a data table.
- Grade changes are announced with words ("Grade 2 to Grade 3"), not only color.
- Moisture and temperature always show units and time stamps.
- Keyboard: bin list → bin detail → action → confirm.
- Reduced motion disables chart animation.
- At 360 px the quality chart reflows to its text summary and data table with no horizontal overflow, and action buttons are 44 px; axe reports no serious/critical violations with the bin detail and sell dialog open.
- The chart's accessible name carries the same words as the visible grade change ("Grade 2 to Grade 3 on day 46"), and the projection band is announced as an estimate.

## Player mental model and learnability

- **Prerequisites:** the student has grain in a bin and knows storage has a cost.
- **Likely misconception:** stored grain keeps its harvest grade and value. The bin card must show grade, moisture, temperature and days held with a trend.
- **First success:** open a bin, read the nightly change with its cause, and run the sell-or-hold projector once.
- **Teaching order:** bin card, nightly journal line, the trend projection, drying and aeration, then a quality alert.
- **Safe practice:** the projector is an estimate, and bin actions preview cost and resulting grade before commitment.

## Usability risks

- **Selling on the harvest grade** - prevention: the sale preview uses the regraded value; recovery: the ticket shows the grade applied and the difference from the original.
- **Ignoring a heating bin** - prevention: a hot or wet bin raises a red-flag card with a clock; recovery: aerate, dry or sell now side by side with costs.
- **Trusting the hold projection as a promise** - prevention: the projector labels price drift and quality loss as estimates with assumptions; recovery: the nightly journal shows what actually happened.
- **A night with no posted change read as zero loss** - prevention: the journal distinguishes "no change posted" from "$0"; recovery: the quality history shows the last measured value with its date.
- **A disabled Sell with an invisible reason** - prevention: when the lot is under a contract band or the buyer is closed, the button states the reason; recovery: the dialog offers the alternate channel or the hold option.

## Emotional experience and pacing

- **Before:** the quiet pressure of a full bin - grain is money.
- **During:** watching a trend, deciding whether patience is still paying.
- **After:** resolve to sell, dry or keep, with a reason.
- **Peak and ending:** the grade-step moment on the chart is the peak; the sale ticket at regraded value is the ending. Remove regret-baiting - a loss is attributed, not scolded.

## Juice and feedback moments

- **Nightly quality line** (level 1): the journal posts moisture, grade and value change with a cause; reduced motion: same; sound: none.
- **Grade step** (level 2): the chart marks the step and the bin card chip changes; reduced motion: text update; sound: none.
- **Drying batch** (level 2): the bin card shows recovery progress and cost; reduced motion: static text; sound: dryer hum, opt-in.

## Open questions

- Do students sell before quality drops, or only after a price rally fails?
- Is the sell-or-hold projector persuasive enough, or does price drift dominate it?
- Should aeration automation be trusted by default with a confirmation, or always stay manual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bin shows grade, moisture, temperature, days held and estimated value.
- [ ] The nightly quality change appears in the journal with a reason and a value effect.
- [ ] The sell-or-hold projector includes quality loss, not just price drift.
- [ ] Drying shows cost and expected grade recovery before commitment.
- [ ] The settlement uses the regraded value, and the ticket shows it.
- [ ] The same seed produces the same nightly quality path and the same settlement.
- [ ] Every bin number is unit-labelled (°C, %, bu, $) and stamped with the day it was measured; a missing measurement reads "not tested".
- [ ] The sell-or-hold projector labels price drift and quality loss as estimates with their assumptions, and the sale receipt shows the regraded value it applied.
- [ ] A night with no change reads "no change posted", never −$0, and a bin that was never sampled shows no grade.
- [ ] At 360 px the chart reflows to the text summary and table with no horizontal overflow, actions are 44 px, and axe is clean with the bin detail open.
- [ ] A test names that settlement uses the regraded value, not the harvest grade.

## Core dependencies (out of scope)

- The nightly stored-quality aging model and whether it mutates the lot grade that settlement reads.
- Drying recovery of grade and its cost.
- Bin capacity, aeration and temperature models.
- The elevator pricing path that must consume the regraded value.
