# Flower value-added farmer (bouquets, wreaths, dried stems) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/97-flower-value-added-farmer.md`. Focus: the Guided Farm experience of turning cut stems into finished goods - bouquets, wreaths and dried products - while chasing shelf life, packaging, spoilage and premium outlets.

## Player fantasy

You are the maker at the end of the row. Stems come in raw and leave as something a shop wants: a wrapped bouquet, a wreath, a bundle of dried stems that lasts for months. You feel the craft of it - choosing which stems go together, watching a batch mint into a finished lot, racing the shelf-life clock - and you understand exactly why a product sold for what it did.

## Goals

- **See the workshop state**: raw and finished lots, line ids and capacity, shelf life remaining, spoilage, prices, and the next enabling step.
- **Secure raw stems**: harvest and process a stem lot with a grade, a unit, provenance and one-time consumption.
- **Build lines deliberately**: a postharvest line and a processing line with catalog validation, capital cost, NAV presence, unique ids and a daily capacity.
- **Batch with intent**: turn stems into bouquets, wreaths or dried products with a yield ratio, integer quantities, labour and energy charges, per-line per-day capacity, and a bounded batch count.
- **Package and manage shelf life**: dated shelf life, a one-time expiry haircut, and packaging that changes state rather than being a label.
- **Sell finished goods**: direct and specialty outlets that reject spoiled or untraceable goods and ignore any price the player types.
- **Keep lineage and spoilage honest**: finished-good lineage back to a raw stem lot, spoilage observable, and a spoiled batch never re-sold or haircut twice.
- **Repeat profitably**: a second batch and sale cycle across a year boundary.

## Where it appears

- **Guided Farm:** a Workshop desk with a **Lines panel** (each line's id, capacity, condition), a **Batch builder** (input lot, product, quantity, expected output), a **Shelf-life board** of finished lots, a **Sales counter**, and a **Lineage drawer** per lot. Suggestion cards, journal and inbox.
- **Manual:** the postharvest, value-added and market tool groups - `get_value_added_status`, `get_postharvest_status`, `build_postharvest_line`, `build_processing_line`, `process_value_added_batch`, `get_lot_provenance`, `sell_direct` - as schema-driven forms with lot and line pickers. Brief here.
- **AI cockpit:** a workshop job view listing batches, sales, spoilage events and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Lines panel and Shelf-life board: capacity today, lots nearing expiry, and a batch that could run.
2. **Choose** a move: process raw stems, build a line, start a batch, package, or sell.
3. **Confirm** after a preview: input lot and quantity consumed, expected output, labour and energy cost, shelf life of the output, and the price band.
4. **See** the result: a finished lot minted with an id and a shelf-life date, the input lot reduced once, and a journal line.
5. **Plan** the next batch or sale on the plan queue, guided by the shelf-life board.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read workshop | Workshop desk | - | Lots, lines, capacity, shelf life, prices |
| Process raw stems | Raw lot > Process | Lot, line | Graded raw lot with unit and provenance |
| Build a line | Lines panel | Line kind | Posts capital; creates a NAV-bearing line with a unique id |
| Start a batch | Batch builder | Input lot, product, quantity | Consumes input once; mints a finished lot with shelf life |
| Package | Finished lot > Package | Lot, packaging | Changes the lot's sale state and shelf life |
| Sell finished goods | Sales counter | Lot, quantity, outlet | Settles at the engine price; posts cash or receivable |
| Read lineage | Lot > Lineage | Lot | The chain from finished good back to raw stems |
| Sample and audit | Lot > Sample | Lot | Records an audit entry for traceability |

- **Pickers over ids:** input lots and lines are chosen from the Lines panel and Shelf-life board by product, grade, unit and days remaining - a typed lot id or line id is never required.
- **Bounded numbers:** batch quantity is whole stems capped by the input lot and by today's remaining line capacity, with a live expected-output readout; packaging is a select; every sale price is read-only with "set by the market", and every output shows its shelf-life date.

## Screens and panels

- **Lines panel:** one card per line with its id, kind, capacity per day, condition, and today's batches run against capacity.
- **Batch builder:** a form with the input lot (pick from a list, never typed), product choice, quantity with the unit, a live expected-output readout, a cost breakdown (labour, energy), and a shelf-life estimate for the output.
- **Shelf-life board:** finished lots as cards sorted by days remaining, each with grade, quantity, unit, packaging state and an expiry date; amber under three days.
- **Sales counter:** outlet rows with what each accepts (product, grade, traceability), standing, quantity and the settled price.
- **Lineage drawer:** a vertical chain - finished lot -> batch -> raw stem lot -> field - with ids and dates at each step.
- **Empty state:** "No lines yet. A postharvest line grades stems; a processing line turns them into bouquets."

## Feedback and consequences

- **Before commitment:** input consumed, expected output, labour and energy cost, capacity left today, shelf life of the output, and an estimated sale band.
- **After commitment:** "Batch 14: 200 stems -> 40 bouquets, grade A, shelf life 6 days"; "Packaged 40 bouquets - sale state upgraded"; "Sold 12 bouquets at 6.40; cash posted".
- **Warnings:** a lot expiring in two days; a batch over capacity; a sale outlet that requires traceability that is missing; a line in poor condition.
- **Never hide:** the shelf-life date, the spoilage share when it happens, or that the price is engine-settled.
- **In-dialog receipt:** a batch, package or sale ends in place with the finished lot id, quantity and unit, shelf-life date, labour and energy lines and the settled or estimated price - with "Run another batch".
- **Deal visible before commitment:** the batch builder shows input consumed once, expected output, capacity left today, the cost breakdown and the output's shelf-life estimate before the batch starts; a sale shows the outlet's accepted grade and traceability requirement.

## Progression and unlocks

- **New player:** one postharvest line, one batch, one sale.
- **Mid game:** a processing line, packaging, and a second product.
- **Later:** multiple lines, premium outlets, dried products that outlast a year boundary, and a season recap on spoilage avoided versus suffered.

## Failure and recovery

- "This batch exceeds today's capacity (3 of 2 runs)." -> the next day's slot.
- "This lot has 1 day of shelf life; package it or sell it now." -> both actions.
- "This outlet requires traceability; record a chain audit first." -> the audit action.
- "A spoiled batch cannot be sold or haircut again." -> the disposal action with the loss line.
- "No flower raw-input product exists for this line." -> an honest unavailable state, not a generic substitute.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Line labour appears as a cost and a capacity: the desk shows the crew on the line, hours, and what is queued.
- A line is an asset with condition; if it degrades, the card says so and capacity drops honestly.
- Night runs the spoilage and shelf-life pass; the morning shows a notice per expired lot, once.

## Accessibility and comfort

- Full keyboard path: Workshop desk -> batch builder -> confirm; focus is trapped and restored.
- No color-only expiry: days remaining, a date and a word ("fresh", "aging", "expiring").
- Units always: "40 bouquets", "6 days", "6.40 each", "200 stems".
- The lineage drawer has a text list; the shelf-life board has a table toggle.
- Reduced motion stops count-ups; final values appear.
- 8th-grade copy; "yield ratio", "traceability", "haircut" and "lineage" are explained on first use.
- At 360 px the Lines panel, batch builder and Shelf-life board stack with no horizontal overflow; batch, package and sell controls keep 44 px targets and every expiry keeps its date and word.
- Axe is clean (no serious/critical) on the Workshop desk with the batch dialog open, and each control's name matches its visible label ("Start batch", not the tool name).

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold or transformed; a finished good can spoil; a batch consumes its input.
- **Likely misconception:** that processing is free money. The correction is the cost breakdown and the shelf-life clock shown before the batch.
- **First success:** one raw lot turned into a finished lot that sells.
- **Teaching order:** raw stems and grading, then one line, then one batch, then shelf life and packaging, then premium outlets, then lineage.
- **Safe practice:** practice mode; a batch is previewed with its inputs and output; a sale is inspectable.

## Usability risks

- **The input lot is consumed twice** - prevention: the batch preview shows the one-time consumption and the lot decreases once; recovery: the invariant notice and the ledger.
- **Shelf life is forgotten** - prevention: days remaining on every card, amber under three; recovery: sell, package or dispose.
- **A spoiled lot is re-sold** - prevention: the outlet rejects it with a reason; recovery: disposal with a loss line.
- **An estimated price is trusted as settled** - prevention: estimate vs settled markers; recovery: the receipt.
- **A line row disabled with no visible reason** - prevention: a line at capacity or in poor condition says "2 of 2 runs today" or "needs repair" on the card; recovery: the next-day slot or the repair action.
- **An unknown shelf life read as fresh** - prevention: a lot without a published shelf life shows "shelf life not published", never a green card; recovery: the sample or audit action records it.

## Emotional experience and pacing

- **Before:** creative anticipation - what can I make from these stems?
- **During:** focused craft, with a small clock ticking in the background.
- **After:** pride in a finished product; urgency when shelf life runs.
- **Peak and ending:** the peak is the first premium sale of your own product; the ending is the recap of what spoiled and what sold. Remove the feeling of busywork: every batch should visibly add value or teach why it did not.

## Juice and feedback moments

- **Batch mints** (level 2): the finished lot card slides in with its id and shelf-life date; reduced motion: static card; sound: a soft machine hum, opt-in.
- **Packaging applied** (level 2): the lot's wrapper tag changes and the sale state upgrades; reduced motion: static tag; sound: a paper rustle, opt-in.
- **Premium sale settles** (level 3): the ticket lines settle and the outlet standing nudges; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Spoilage event** (level 2): the lot card goes amber and then gray with the loss amount; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Do students need a visual "bouquet" to feel the craft, or does a lot card with a good name carry it?
- Is packaging best taught as a state upgrade or as a separate product?
- How much spoilage is instructive before it feels punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A raw lot is consumed exactly once by a batch, and the preview says so.
- [ ] A finished lot is minted with a unique id, a positive quantity and a shelf-life date.
- [ ] Every finished lot shows days remaining and an expiry date, and packaging changes its state.
- [ ] Spoilage happens once per lot with a notice and a loss line, and a spoiled lot cannot be re-sold.
- [ ] Sale outlets reject spoiled or untraceable goods with a reason and never accept a typed price.
- [ ] The lineage drawer reaches a raw stem lot from any finished lot.
- [ ] Line capacity, cost and condition are visible before a batch starts.
- [ ] Each stage (orientation, raw supply, lines, batching, shelf life, sales, lineage) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or id appears on the Lines panel, batch builder or Sales counter; lots and lines are picked from named rows.
- [ ] The batch preview shows input consumed once, expected output, cost, capacity and shelf life before it starts, and the receipt shows the finished lot and its expiry.
- [ ] A disabled line or outlet carries its reason in visible text, and an unknown shelf life is labelled, not shown as fresh.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the spoilage rule: an expired lot is haircut once, is never re-sold, and leaves one loss line.

## Core dependencies (out of scope)

- Product ids for bouquet, wreath and dried stems, the stem-to-bunch yield ratio, packaging state and shelf-life rules are catalog/engine truth; the UI shows an honest gap if a product does not exist.
- Line capacities, labour and energy rates and spoilage shares are engine models.
- Traceability gates and finished-good sale blocks are engine authority.
- If the engine has no flower NAV bucket, the desk shows the combined bucket with a note rather than a made-up split.
