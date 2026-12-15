# Value-added processing + direct-marketing farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md`. Focus: the Guided Farm experience of turning raw lots into finished goods and selling them direct.

## Player fantasy

You are the maker as much as the grower: your name is on the label, and the cooler, the cheese cave and the market table are your shop. You want to feel raw lots become finished goods you can price, defend and sell - and to never lose a batch to a date you forgot.

## Goals

- **Build a line you understand:** choose a wash/pack or processing line, see its daily capacity, condition and cost, and know what it can make before you pay for it.
- **Keep the kitchen honest:** run batches that consume real raw lots, respect kg quantities and capacity, carry provenance and chain-audit evidence, and roll back cleanly when a batch is rejected.
- **Own shelf life:** every finished lot shows days remaining, storage condition and spoilage state, and nothing spoiled quietly reaches a buyer.
- **Sell where the margin is:** compare direct, CSA, food-hub, specialty-contract and spot outlets on the same finished lot, with engine-priced offers and every fee visible.
- **Keep the promises that make the premium:** cleanout, refuge, identity preservation, samples and specialty documents are checklist work with dates, not paperwork afterthoughts.
- **Close the year:** a recap that reconciles raw cost, line capital, labor, energy, spoilage, channel friction, receivables and inventory, so next year's product mix is a decision rather than a guess.

## Where it appears

- **Guided Farm:** the Processing desk with a "Today's run" card, line cards, the cooler strip, the batch builder, the market stall and the promise checklist; journal and inbox carry each batch and sale.
- **Manual:** the value-added, storage and markets tool groups with schema-driven forms and lot/line pickers - brief here.
- **AI cockpit:** a job view listing each call, its arguments, the resulting lot and cash deltas, and rejected calls with codes such as `DUPLICATE_BATCH` - brief here.

## Core loop

1. **Notice** the Processing desk: raw lots waiting, line capacity left today, finished lots aging in the cooler, and any batch inside its last shelf-life days.
2. **Choose** the next honest job: build or service a line, run a batch, move a lot to cooler storage, file a specialty document, or sell.
3. **Confirm** after a preview naming input kg, expected yield, labor and energy cost, capacity used, shelf-life date and the outlet's net.
4. **See** the result: a batch receipt with its new lot id, the cooler strip updated, cash or receivable posted, and a journal line in plain language.
5. **Plan** tomorrow: which raw lot to run, which finished lot to sell before it ages, which contract delivery window is next - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build a wash/pack line | Processing desk > Lines > Build | Line kind, location, cash down | Posts capital, creates a line card with capacity and condition |
| Build a processing line | Processing desk > Lines > Build | Line kind (cheese, butter, canning, freezing, curing), location | Same, with the recipe set that line can run |
| Run a raw-lot batch | Processing desk > Today's run > New batch | Raw lot, quantity kg, line | Consumes the lot, charges labor and energy, mints a graded finished lot with shelf life |
| Run a value-added batch | Processing desk > Today's run > Recipe | Recipe, raw lots, batch size | Same, with yield ratio and chain-audit evidence attached |
| Move a lot to cooler | Cooler strip > Lot > Store | Lot, storage slot | Sets storage condition and starts or adjusts the shelf-life clock |
| Sell direct | Market stall > Direct | Finished lot, quantity, channel | Books the sale at the engine price; direct capacity and standing checked |
| Sign a specialty contract | Market stall > Contracts | Product, volume, delivery window | Locks terms; the premium stays conditional on IP and cleanout evidence |
| File a specialty document | Promise checklist | Contract, document type | Records evidence and unblocks delivery |
| Record isolation / sample a lot | Promise checklist | Lot, field or line | Keeps cleanout and refuge compliance visible against the contract |
| Settle a contract | Market stall > Contracts > Settle | Contract, delivered lots | Posts final settlement and any collections |
| Run a raw-lot batch (detail) | Today's run > New batch | Raw-lot picker sorted by shelf life showing kg available, grade and provenance; quantity in whole kg bounded 1 to lot kg, defaulting to min(lot kg, line capacity left); line picker shows capacity left today and condition | Consumes the lot and mints a finished lot; an over-capacity entry is explained inline with tomorrow's slot |

## Screens and panels

- **Processing desk header:** cash, today's capacity used across lines, raw kg waiting, finished kg in the cooler, oldest shelf-life badge, next contract window.
- **Line card:** line name and id, kind, capacity per day with a used/remaining bar, condition, power and labor requirement, last run, and a service action.
- **Batch builder:** raw-lot picker with kg available and provenance; product preview with expected finished kg, yield ratio, labor and energy cost, shelf-life date; a one-line "what this makes" summary.
- **Cooler strip:** one tile per finished lot: product, kg, grade, days of shelf life left, storage condition, spoilage badge, and Sell or Move actions. Spoiled lots stay visible, greyed, with the reason and a disposal action - never hidden.
- **Market stall:** outlets as comparable cards (direct, CSA share, food hub, specialty contract, spot), each showing eligibility, engine price, fees, capacity left and a net estimate.
- **Promise checklist:** cleanout, refuge, IP evidence, sample and delivery documents, each with due date, status and the lot it applies to.
- **Sale ticket:** product, kg, unit price, premiums, fees, commission, net - each line marked engine-settled or estimate.
- **Empty state:** "Nothing in the cooler yet. Build a wash/pack line, then run your first raw lot - the desk shows the batch size it can handle."

## Feedback and consequences

- **Before commitment:** raw kg to be consumed, expected finished kg and grade, labor and energy charge, capacity remaining after the run, shelf-life date, and the outlet net with every fee.
- **After commitment:** a batch receipt with the new lot id, the line capacity bar updated, a cooler tile, and a journal line in plain language ("Ran your carrot lot into washed bunched carrots; labor and energy posted").
- **Warnings:** lot inside its last shelf-life days, spoilage flag, line at capacity, specialty delivery window approaching with a missing IP document, direct standing below the channel minimum.
- **Never hide:** that a lot is spoiled even if an outlet would accept it; the difference between a quoted price and a settled net; which costs are estimates before the batch runs.
- **The deal is visible before commitment:** the batch preview restates raw lot id and grade, kg consumed, expected finished kg and grade, labour and energy, capacity after the run, shelf-life date and the outlet net with each fee.
- **In-dialog receipt:** a batch or a sale ends with a receipt in the dialog - seal, the new lot id and date or the net lines, the lesson, and "Do another" - not a toast after the dialog closes.

## Progression and unlocks

- **New player:** one wash/pack line, one raw lot, one direct sale - "Wash and pack your first lot" then "Sell it at the farm stand".
- **Mid game:** a processing line with a recipe, the cooler and shelf-life management, a CSA roster and the promise checklist.
- **Later:** multiple lines and recipes, specialty contracts with identity-preserved premiums, several direct channels, and a year-end product-mix recap.

## Failure and recovery

- "This batch needs more raw kg than the lot holds." -> pick another lot or reduce the batch; the entered numbers stay in the form.
- "That batch id already exists." -> open the existing batch; nothing is consumed twice.
- "This lot is past its shelf life and cannot be sold as food." -> show the disposal or salvage action and the loss that will post.
- "The contract delivery window closes soon and identity-preservation evidence is missing." -> link straight to the missing document.
- "This finished lot inherits a withdrawal from the source herd." -> show the herd, days remaining, and every blocked outlet.
- Every rejection stays in the journal with preserved inputs and the next valid action.

## Workers and automation

- Each line shows assigned crew, hours per batch and a labor cost line; a batch queued without crew says so and when it would run.
- Owned automation (cooler controller, packing line) is a machine card with condition, power and last run - and a manual alternative always remains.
- The plan queue can stage "file IP document -> run batch -> settle contract" and shows which step is waiting.

## Accessibility and comfort

- Keyboard path: desk -> line card -> batch builder -> confirm; focus is trapped in the builder and restored to the line card on close.
- No color-only spoilage or premium: badge, icon and word ("Spoiled - 2 days past").
- Units everywhere with tabular figures: kg, lb on a secondary line, dollars, hours, kWh.
- The cooler strip has a table view sorted by shelf life; the yield view has a text summary.
- Reduced motion turns off count-ups and cooler-tile transitions; the final numbers appear at once.
- 8th-grade copy; "yield ratio", "identity preservation" and "cleanout" are explained on first use.
- 360 px width is the reference phone: the cooler strip becomes a one-column list sorted by shelf life, the outlet cards stack, and the sale ticket wraps rather than scrolling the page sideways.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the batch builder open, and each control's accessible name matches its visible label ("Run batch", not "process_harvest_lot").

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold as-is or transformed; a batch uses inputs and time; a price is not the same as a net.
- **Likely misconception:** that processing is free money. The batch preview must show labor, energy, shrink and shelf life before the first run; the margin line is the correction.
- **First success:** running one small batch and seeing a finished lot with its own id, grade and date in the cooler.
- **Teaching order:** raw lot -> one batch -> cooler and shelf life -> direct sale -> promise checklist -> specialty contract.
- **Safe practice:** practice mode with a small raw lot; a batch can be previewed without committing; a direct sale is reversible only before settlement, and the ticket says so.

## Usability risks

- **A batch is run on the wrong raw lot** - prevention: the confirm header names the lot id, product, kg and grade; recovery: cancel before confirm, or open the batch receipt to see exactly what was consumed.
- **Shelf life is forgotten until spoilage** - prevention: the cooler strip sorts by days remaining and the desk header shows the oldest date; recovery: an amber "sell or process today" card names the lot and the outlet.
- **The specialty outlet is trusted to catch spoilage** - prevention: every outlet card shows the lot's spoilage state before the ticket, not only the price; recovery: the UI blocks the sale and the journal explains why, even where the engine gate is weaker.
- **A quoted premium is read as guaranteed** - prevention: the ticket marks the premium as conditional on IP/cleanout evidence and shows it as an estimate until settlement; recovery: the settlement receipt reconciles each premium line.
- **A cooler lot with no temperature reading shows a green storage condition** - prevention: "condition not measured" with the last reading date, never a green tick; recovery: take a reading or move the lot before selling.
- **The specialty-document dialog traps focus** - prevention: Escape with a discard guard and focus returning to the checklist row; recovery: the document type entered is kept as a draft.

## Emotional experience and pacing

- **Before:** maker's anticipation - raw lots on the bench, a clean line, the day's plan.
- **During:** focused, tactile attention: kg in, kg out, dates, a document due.
- **After:** pride when the batch receipt and the sale ticket agree; a small pang when a lot is lost.
- **Peak and ending:** the first specialty contract settled with all its evidence is the peak; the year-end recap is the ending. Remove the feeling of clerical fog: every promise is one checklist, not a drawer of paper.

## Juice and feedback moments

- **Batch minted** (level 2): the finished lot slides into the cooler strip with its id and date, yield counts to the settled kg; reduced motion: tile appears with final numbers and a brief highlight; sound: a soft kitchen chime, opt-in.
- **Spoilage warning** (level 2): the cooler tile turns amber with days left and the action; reduced motion: static amber tile; sound: one low note, opt-in.
- **Specialty contract settled** (level 3): the premium line lights once, the checklist folds to all-clear, and net counts to the settled value; reduced motion: final ticket with the all-clear stamp; sound: quiet, warm completion, opt-in.
- **Market day** (level 2): sold lots leave the stall and the day's total settles; reduced motion: final total; sound: a soft market murmur, opt-in.

## Open questions

- How many recipes and line kinds can a student compare before the desk should collapse to a single "best next batch" suggestion?
- Is the cooler strip or the market stall the better place to teach shelf life - where the loss happens, or where the money is?
- Should direct channels have a named regular customer, or stay an abstract channel capacity?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A batch preview names the raw lot, kg consumed, expected finished kg, labor, energy, capacity and shelf-life date.
- [ ] The cooler shows days remaining for every finished lot, and a spoiled lot is visible with a reason and a disposal action.
- [ ] No sale outlet presents a spoiled or withdrawal-blocked lot as sellable, even if the outlet card is where the player first looks.
- [ ] Direct and specialty outlets are compared on the same lot with engine prices and itemized fees.
- [ ] The promise checklist shows each specialty document with its due date and the delivery window it protects.
- [ ] A rejected batch preserves the player's inputs and consumes nothing.
- [ ] A finished lot's provenance (source lots, line, batch id) is inspectable from the lot tile.
- [ ] No raw tool name, JSON or id appears on the Processing desk; raw lots, lines, outlets and documents are pickers labelled by product, grade and channel.
- [ ] Every number (kg, batch size, yield, hours, kWh, shelf-life days, $) is bounded, unit-labelled and defaulted where safe; estimates (yield, premium) are marked and missing values are "not published".
- [ ] The batch builder shows the full deal - lot, kg, yield, cost, capacity, shelf life - before confirm, and every batch or sale ends in an in-dialog receipt.
- [ ] With the batch builder open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the guard: a batch larger than the lot is refused without consuming anything, and a spoiled lot is blocked at every outlet.

## Core dependencies (out of scope)

- Line capacity, yield ratios, finished-good pricing, spoilage haircuts and settlement are engine authority; the UI displays them and never recomputes them.
- Raw-lot provenance, integer kg quantities, unit conversion and one-time Night spoilage are engine state the UI reads.
- Direct-channel capacity, specialty contract terms, IP/cleanout/refuge evidence and collection timing are engine rules; the UX assumes they arrive as structured results, not free text.
- Any value the engine does not publish (for example a condition-adjusted resale value for a line) keeps an honest unavailable state instead of a UI estimate.
