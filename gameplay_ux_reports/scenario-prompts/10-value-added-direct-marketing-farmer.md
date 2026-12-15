# Value-added processing + direct-marketing farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the processing spine is one of the strongest surfaces in the dashboard (line cards with capacity and aging clocks, a capacity planner, a guided batch wizard, the packhouse grade ladder and shelf clocks, a lot inspector and a read-only sale panel at `processing-desk.tsx:296-688`), but the cooler strip, promise checklist, comparable outlet cards and a processing-aware year-end recap are missing, and the batch preview defers labour and energy to "posted by the engine" (`processing-plan.ts:611`).

## What the prompt asks for

- Build a line you understand: a wash/pack or processing line with daily capacity, condition, cost and what it can make before you pay.
- Keep the kitchen honest: batches that consume real raw lots in kg, respect capacity, carry provenance and chain-audit evidence, and roll back cleanly.
- Own shelf life: every finished lot shows days remaining, storage condition and spoilage state, and nothing spoiled quietly reaches a buyer.
- Sell where the margin is: direct, CSA, food hub, specialty contract and spot compared on the same finished lot, with engine-priced offers and every fee visible.
- Keep the promises that make the premium: cleanout, refuge, identity preservation, samples and specialty documents as a dated checklist, not paperwork afterthoughts.
- Close the year: a recap reconciling raw cost, line capital, labour, energy, spoilage, channel friction, receivables and inventory, so next year's product mix is a decision rather than a guess.
- A Processing desk with a "Today's run" card, line cards, a cooler strip, a batch builder, a market stall and a promise checklist.
- Journal and inbox carry each batch and sale; rejected calls show plain codes.
- Keyboard path through desk -> line -> builder -> confirm; no colour-only spoilage or premium; kg and lb; a cooler table sorted by shelf life; reduced motion; first-use glossary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processing desk header (capacity used, raw kg waiting, finished kg, oldest shelf badge, next contract window) | partial | partial | partial | Desk chips count records, finished lots, inventory value and held lots (`processing-desk.tsx:820-829`); line cards and `PackhouseCard` carry capacity and shelf clocks; no raw/finished kg header and no contract window |
| Line card with capacity, condition, power, labour, last run and service | partial | partial | partial | `LineCard` shows used/capacity today, gauge, batches, oldest batch and days to expiry, next best action, lot inspector and a read-only sale panel (`processing-desk.tsx:296-396`); condition, power, labour and last run are not shown |
| Batch builder: raw lot picker with provenance, expected finished kg, yield, cost and shelf-life date | partial | partial | partial | Wizard steps Line -> Input -> Quantity -> Review (`processing-batch-wizard.tsx:19-369`); `batchPreview` computes planned/output kg, shelf life and estimate gross (`processing-plan.ts:543-621`) but prints `Cost: posted by the engine (labour + energy)` (`:611`) |
| Cooler strip with per-lot days left, storage condition, spoilage badge, Sell or Move | partial | partial | partial | Packhouse graded lots list with days left, grade ladder and dispose/salvage path (`processing-desk.tsx:552-680`); storage structures and lot passports (`storage-desk.tsx:168-227`); no single cooler strip and no Move-to-cooler verb |
| Market stall: comparable outlet cards on the same lot with fees and net | partial | partial | partial | Saleable-lots table and buyer board (`market-depth.tsx:55-218,255-449`); the wizard offers channel buttons only after lot selection (`grain-sale-wizard.tsx:63-66,245-259`); no side-by-side net per outlet |
| Promise checklist (cleanout, refuge, IP, sample, delivery docs) | no | no | no | No component; the seed board shows refuge and cleanout for seed lots only (`seed-production-card.tsx:111-124`) and the sprayer card shows cleanout cost (`sprayer-hygiene-card.tsx:125-139`), neither tied to a specialty contract |
| Sale ticket with engine-settled versus estimate lines | partial | partial | partial | Wizard estimate ticket and "Estimate only" note (`grain-sale-wizard.tsx:120-140`); grouped settlement rows with estimate markers (`market-depth.tsx:468-528`); persisted receipts show net only (`:548-618`) |
| Finished-lot provenance inspectable from the tile | partial | partial | partial | Line-card lot inspector names source lot, produced day/year, age, shelf, quantity, grade and value (`processing-desk.tsx:371-385`); `FinishedGoodView` carries `sourceLotId` but no batch or line id (`protocol.ts:2594-2608`) and the tile itself does not open it |
| Warnings: last shelf days, spoilage, line capacity, delivery window, missing IP doc, standing | partial | partial | no | Aging clock and packhouse expiry warnings (`processing-desk.tsx:158-195,628-675`); line-full state (`:528-532`); no delivery-window, IP-document or standing warning in the processing desk |
| Rejected batch preserves inputs and consumes nothing | partial | partial | partial | Dialog validation keeps entered values and marks the field (`action-dialog.tsx:212-230,750-780`); plain-language codes (`language.ts:377-393`); no batch-specific duplicate-id or consumption receipt |
| Direct and specialty channels with capacity and standing | partial | partial | partial | `sell-direct` is a catalog action with a channel option (`action-catalog.ts:814-819`); no CSA roster and no direct capacity in the stall |
| Year-end recap reconciling raw cost, line capital, labour, energy, spoilage, channel friction, receivables and inventory | no | no | no | The season recap shows cash, debt, operating line, NAV, herd, growing crops and inventory rows (`season-recap.ts:152-190`), with no processing breakdown |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The batch preview stops at kg and gross: labour and energy are acknowledged but never priced (`processing-plan.ts:611`), so "processing is free money" is exactly the misconception the prompt warns about and the UI cannot correct it.
- No cooler strip: finished lots are split between the packhouse graded-lot list (`processing-desk.tsx:552-680`) and storage structures (`storage-desk.tsx:168-227`), with no one place sorted by shelf life and no Move action.
- No promise checklist anywhere; identity preservation, cleanout, samples and delivery documents have no dated row and no link to the contract that needs them.
- Outlets are not comparable: the wizard shows channel buttons (`grain-sale-wizard.tsx:245-259`) and the buyer board shows per-buyer net estimates (`market-depth.tsx:255-449`), but the same finished lot is never shown side by side across direct, CSA, hub, specialty and spot with fees and capacity.
- Finished-lot provenance lives in the line card's oldest-batch inspector (`processing-desk.tsx:371-385`), not on the lot tile; a second batch on the same line cannot be inspected.
- `PackhouseCard` says harvest, cooling and sale lots are not projected (`processing-desk.tsx:515-518`), so the "cooler" half of the chain is honest about being incomplete.
- Specialty contract documents and delivery windows are not surfaced: `ContractCardView` carries `deliveryDay`, `deliverySlot`, `remainingQuantity`, `receivableCents` and `enablingTool` (`protocol.ts:1253-1281`) but the contract book shows terms, not the evidence checklist (`contract-book.tsx:696-791`).
- The year-end recap has no product-mix breakdown; it reports farm-wide money rows and score components (`season-recap.ts:152-190`).
- There is no "Today's run" recommendation; the player must read every line card to find the batch that is most urgent.

## Proposed UX

- **Processing desk header:** cash, today's capacity used across lines, raw kg waiting, finished kg in the cooler, the oldest shelf-life badge (amber at 5 days, red at 2) and the next contract window. The header is the only always-visible summary.
- **Today's run card:** one recommended batch ("Run the 240 kg carrot lot on the wash line - 300 kg capacity left - est. 192 kg bunched, shelf 12 d") with Run and Pick another.
- **Cooler strip:** one tile per finished lot with product, kg, grade, days left, storage condition, spoilage badge, and Sell or Move actions; the strip has a table view sorted by shelf life. A spoiled lot stays visible, desaturated, with the reason and a Dispose action.
- **Batch builder:** keep the wizard and add labour and energy to the preview as estimate rows when the engine publishes them, plus "capacity after this run" and "shelf-life date". The confirm header repeats lot id, product, kg and grade.
- **Market stall:** outlet cards for the selected finished lot - direct, CSA, food hub, specialty contract, spot - each showing eligibility, engine price, fees, capacity left and net estimate; choosing one opens the sale form prefilled.
- **Promise checklist:** rows for cleanout, refuge, IP evidence, samples and delivery documents, each with due date, status, the lot it applies to and the contract window it protects; a missing row blocks the specialty delivery with a link.
- **Primary flow:** desk -> Today's run -> line -> lot -> quantity -> review (kg in/out, cost, shelf, capacity) -> open form -> confirm -> batch receipt with the new lot id -> cooler tile -> sell -> ticket.
- **Empty state:** "Nothing in the cooler yet. Build a wash/pack line, then run your first raw lot - the desk shows the batch size it can handle."

## Data and server needs

- `ValueAddedDeskView` (`protocol.ts:2624-2637`) already carries lines, batches, finished lots and the line catalogue; add per-batch labour minutes, energy cents and a settled batch receipt id so the preview and receipt can be reconciled.
- `FinishedGoodView` (`protocol.ts:2594-2608`) carries no batch id or line id; add both so the cooler tile can open its provenance.
- `PostharvestDeskView` (`protocol.ts:2659-2668`) needs the harvest, cooling and sale lot stages the UI currently declares unprojected (`processing-desk.tsx:515-518`).
- Project specialty contract documents and delivery windows from the contract book (`ContractCardView`, `protocol.ts:1253-1281`) into the promise checklist.
- Add direct-channel capacity, standing and fee rows to `SalesDeskView` (`protocol.ts:1398`) so the stall can compare outlets on one lot.
- Extend `PreviewResult.details` for batches with consumed lot id, kg, output lot id, labour, energy and shelf date; `action-dialog.tsx:983` already renders tickets and waterfalls.
- Add the processing breakdown to the season recap input and render it as settled and estimated rows (`season-recap.ts:152-190`).
- Keep `redactSeeds`; lot ids, kg, dates and cents must survive redaction.

## Accessibility

- Keyboard path: desk -> line card -> guided batch -> step list -> confirm; focus is trapped in the wizard and dialog (`action-dialog.tsx:137`) and restored to the line card on close.
- No colour-only spoilage or premium: badge, icon and word ("Spoiled - 2 days past"), matching the storage flags (`storage-desk.tsx:296-320`).
- Units everywhere with tabular figures: kg, lb on a secondary line, dollars, hours, kWh.
- The cooler strip has a table view sorted by shelf life; the yield and outlet comparison has a text summary.
- Reduced motion turns off count-ups and cooler-tile transitions; final numbers appear at once (`juice.ts:8-12`).
- 360 px: the cooler strip becomes a one-column list sorted by shelf life, the outlet cards stack, and the sale ticket wraps rather than scrolling the page sideways.
- 8th-grade copy; "yield ratio", "identity preservation" and "cleanout" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold as-is or transformed; a batch uses inputs and time; a price is not the same as a net.
- **Likely misconception:** that processing is free money. The batch preview must show labour, energy, shrink and shelf life before the first run; the margin line is the correction.
- **First success:** running one small batch and seeing a finished lot with its own id, grade and date in the cooler.
- **Teaching order:** raw lot -> one batch -> cooler and shelf life -> direct sale -> promise checklist -> specialty contract.
- **Safe practice:** practice mode with a small raw lot; a batch can be previewed without committing; a direct sale is reversible only before settlement, and the ticket says so.

## Usability risks

- **A batch is run on the wrong raw lot** - prevention: the confirm header names lot id, product, kg and grade; recovery: cancel before confirm, or open the batch receipt to see exactly what was consumed.
- **Shelf life is forgotten until spoilage** - prevention: the cooler sorts by days remaining and the header shows the oldest date; recovery: an amber "sell or process today" card names the lot and the outlet.
- **The specialty outlet is trusted to catch spoilage** - prevention: every outlet card shows the lot's spoilage state before the ticket, not only the price; recovery: the UI blocks the sale and the journal explains why, even where the engine gate is weaker.
- **Trust risk: a quoted premium is read as guaranteed** - prevention: the ticket marks the premium conditional on IP/cleanout evidence and shows it as an estimate until settlement; recovery: the settlement receipt reconciles each premium line.
- **A cooler lot with no temperature reading shows a green storage condition** - prevention: "condition not measured" with the last reading date, never a green tick; recovery: take a reading or move the lot before selling.
- **The specialty-document dialog traps focus** - prevention: Escape with a discard guard and focus returning to the checklist row; recovery: the document type entered is kept as a draft.

## Emotional experience and pacing

- **Before:** maker's anticipation - raw lots on the bench, a clean line, the day's plan.
- **During:** focused, tactile attention: kg in, kg out, dates, a document due.
- **After:** pride when the batch receipt and the sale ticket agree; a small pang when a lot is lost.
- **Peak and ending:** the first specialty contract settled with all its evidence is the peak; the year-end recap is the ending. Remove the feeling of clerical fog: every promise is one checklist, not a drawer of paper.

## Juice and feedback moments

- **Batch minted** (level 2): the finished lot slides into the cooler strip with its id and date, and yield counts to the settled kg; reduced motion: tile appears with final numbers and a brief highlight; sound: a soft kitchen chime, opt-in.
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
- [ ] A batch preview names the raw lot, kg consumed, expected finished kg, labour, energy, capacity and shelf-life date.
- [ ] The cooler shows days remaining for every finished lot, and a spoiled lot is visible with a reason and a disposal action.
- [ ] No sale outlet presents a spoiled or withdrawal-blocked lot as sellable, even if the outlet card is where the player first looks.
- [ ] Direct and specialty outlets are compared on the same lot with engine prices and itemized fees.
- [ ] The promise checklist shows each specialty document with its due date and the delivery window it protects.
- [ ] A rejected batch preserves the player's inputs and consumes nothing.
- [ ] A finished lot's provenance (source lots, line, batch id) is inspectable from the lot tile.
- [ ] No raw tool name, JSON or id appears on the Processing desk; raw lots, lines, outlets and documents are pickers labelled by product, grade and channel.
- [ ] Every number (kg, batch size, yield, hours, kWh, shelf-life days, $) is bounded, unit-labelled and defaulted where safe; estimates (yield, premium) are marked and missing values are "not published".
- [ ] The batch builder shows the full deal - lot, kg, yield, cost, capacity, shelf life - before confirm, and every batch or sale ends in an in-dialog receipt (`action-dialog.tsx:695,883`).
- [ ] With the batch builder open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the guard: a batch larger than the lot is refused without consuming anything, and a spoiled lot is blocked at every outlet.

## Core dependencies (out of scope)

- Line capacity, yield ratios, finished-good pricing, spoilage haircuts and settlement are engine authority; the UI displays them and never recomputes them.
- Raw-lot provenance, integer kg quantities, unit conversion and one-time Night spoilage are engine state the UI reads.
- Direct-channel capacity, specialty contract terms, IP/cleanout/refuge evidence and collection timing are engine rules; the UX assumes they arrive as structured results, not free text.
- Any value the engine does not publish (for example a condition-adjusted resale value for a line) keeps an honest unavailable state instead of a UI estimate.
