# Made once, used once - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/09-output-feeds-enterprise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Processing desk and batch wizard let the player pick a lot, bound the quantity to it and preview the expected output before opening the engine form, and settlement tickets are reconciled in the settlement desk, but there is no source-in/product-out/cash-posted strip for a batch, no raw-versus-processed label on the sale picker, and no residue cleanup surface.

## What the prompt asks for

- **Mint once:** a processed output is created exactly once from a source lot.
- **Consume once:** the source lot is decremented once against a real balance and cannot be processed again.
- **Settle once:** the output is sold or consumed once, with one cash or inventory posting.
- **No double-sale:** the processed product cannot also be sold as the original lot.
- **No zero-quantity residue:** no unsellable empty lot inflates inventory or blocks sales.
- **Reconcilable inventory:** source in, product out and cash posted checkable on one screen.
- A **Processing card** with source lots, line, expected output and capacity today.
- An **Inventory drawer**, a sale lot picker labelled raw or processed, and journal lines.
- Manual forms with lot pickers instead of free-text ids.
- AI cockpit entries with source before/after, output lot and settlement posting.
- A **reconciliation strip** with a match tick or mismatch warning.
- A **residue filter** and a **Clean up** action for empty lots.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Source lot picker instead of free text | partial | partial | no | The batch wizard lists lots from records and prefills the action (`processing-batch-wizard.tsx:25-30`, `:55-72`); `processingInputs` normalizes id, product, quantity, unit, grade and value (`processing-plan.ts:77-110`) |
| Quantity bounded by the source lot | yes | partial | no | `maxQuantity = lot.quantity` and inline validation (`processing-batch-wizard.tsx:41-47`, `:157-189`); the engine form still owns the final check |
| Expected output preview | partial | partial | no | `processingPlan` shows input, product, quantity, value, expected output and shelf life when the engine reports them (`processing-plan.ts:112-180`), and the wizard labels it an estimate (`processing-batch-wizard.tsx:74-95`) |
| Reconciliation strip (source in / product out / cash) | no | partial | no | Only the settlement desk reconciles a ticket's net against the posted amount (`settlement-desk.tsx:254`; `ticket-reconcile.ts:36-70`); the processing desk has no equivalent |
| Raw vs processed label on the sale picker | no | no | no | `SaleableLotView` carries `cropId` and `provenanceLotId` but no raw/processed kind (`protocol.ts:647-677`); the sale table shows Lot, Crop, Qty, Grade, Net/unit, Haircut and Moisture only (`market-depth.tsx:72-99`) |
| Double-sale prevention visible | no | no | no | Sale routing is engine-owned (`market-sale-redirect.ts:1-52`; `sell_product` in `markets.ts:900-...`); the UI never shows that a source lot is already consumed |
| Zero-quantity residue handling | partial | partial | no | The saleable list filters `quantity > 0` (`observe-views.ts:868-871`), but storage and processing record lists show every lot with no residue filter (`storage-desk.tsx:376-452`; `processing-desk.tsx:139-152`) |
| Clean-up action for empty lots | no | no | no | No catalog action or tool is named in the UI; the storage desk's quick actions are generic records (`storage-desk.tsx:529-550`) |
| Source lot before/after on a batch | no | no | no | The desk shows the selected record's current fields (`processing-desk.tsx:242-275`); no before/after pair exists |
| Journal line with batch id | partial | partial | no | Journal entries are local turn summaries (`language.ts:66-141`); the batch id is not a first-class journal field |

## Gaps

- The Processing desk is a generic record browser: it groups records by kind and shows a hint list (`processing-desk.tsx:139-152`, `:95-132`), but it does not present a line with source lots, capacity today and a "what this becomes" arrow.
- The wizard preview stops at the lot's current fields; it never shows the source row shrinking or the product lot that will appear, so the "transfer not copy" lesson is not visible.
- Capacity is only a warning when a field name matches capacity (`processing-plan.ts:160-176`); there is no daily-capacity readout with used and remaining.
- Nothing reconciles a batch: no source-in, product-out, cash-posted columns from engine values. The only reconciliation in the product is the elevator ticket in the settlement desk (`ticket-reconcile.ts:40-70`).
- The sale picker cannot tell a raw lot from a processed one, and it does not show provenance even though the protocol carries `provenanceLotId` (`protocol.ts:674`).
- The inventory drawer has no residue filter and no clean-up action; a zero-quantity lot is hidden from sale by an engine-side filter (`observe-views.ts:868-871`) rather than shown and cleaned.
- The processing desk's "Held / withdrawal" badge (`processing-desk.tsx:192-194`) is the only safety state; there is no expiry or shelf-life board.
- The processing wizard picks the first matching action by sort order (`processing-batch-wizard.tsx:33-35`), so the player cannot see which of several lines will run or why one was chosen.
- There is no AI-cockpit transformation summary; the evidence transcript is grouped by tool domain (`decision-trace.ts:166-254`), not by batch.

## Proposed UX

- **Processing card (enterprise desk, above the record browser):** line name and "today: 2 of 6 t used", then one row per source lot - lot id, quantity and unit, quality, days held - with an arrow to "becomes: cheese (expected 180 kg)" and a shelf-life chip. Rows are selectable; selecting one fills the batch form.
- **Batch preview (wizard review):** a two-column before/after: `Raw milk 240 kg → 40 kg` on the left, `Cheese 0 kg → 180 kg` on the right, with labour and energy cost below and an "estimate" tag on the yield. The note keeps "the engine settles yield, grade and value".
- **Reconciliation strip (batch receipt):** three columns - `Source in 200 kg`, `Product out 160 kg`, `Cash/cost posted $36 labour` - with a text verdict `Match` or `Mismatch: 40 kg unaccounted` and an "open ledger line" link. Values come only from the engine receipt.
- **Sale lot picker:** each row labelled `raw` or `processed` and, for processed lots, `from lot <id>`; the sell button is disabled with a reason when a lot is consumed or on hold.
- **Inventory drawer:** a residue filter (`Hide empty`, `Only empty`) and a `Clean up` action on a zero-quantity lot that removes only that lot after a confirmation naming its id.
- **Empty state:** "Nothing to process. Raw lots appear here after harvest or collection." with a link to the harvest journal entry.
- **Primary flow:** notice the Processing card -> pick a source lot -> set kg within the bound -> review the before/after and cost -> confirm in the engine form -> read the reconciliation strip on the receipt -> sell the product lot from the labelled picker.
- **Hierarchy:** one line card, one batch preview, one reconciliation strip; the full lot browser stays one disclosure down.

## Data and server needs

- The processing receipt needs the engine's source-lot delta, output lot id and quantity, and the ledger posting in the TurnResult details; `settlementPreview` already parses ticket-shaped details (`action-dialog.tsx:263-290`).
- Add a `kind: 'raw' | 'processed'` and the source lot id to `SaleableLotView` (`protocol.ts:647-677`); `provenanceLotId` exists but is not rendered.
- Publish processing-line capacity (used and limit) and the shelf-life/expiry per lot in the processing desk slice.
- If the engine exposes a residue-cleanup action, add it to the catalog; otherwise the UI may only flag empty lots, not remove them.
- Expose the batch id on the journal entry so the night processing lines (`shelf-life haircuts`, expiry disposal) can be traced.
- Keep `redactSeeds` unchanged; processing values carry no seed material.

## Accessibility

- Quantities carry units (kg, L, lb) and `tabular-nums`; raw versus processed is a word, not only a colour.
- The reconciliation strip has a text verdict (`Match` / `Mismatch: 40 kg unaccounted`), and the mismatch is also announced politely.
- Keyboard: lot rows are selectable with a process action; the preview summary is announced before the Confirm button.
- Reduced motion: the source-to-product arrow is static and the lot counts snap; no counting animation.
- Plain copy: "mint" never appears; the player reads "made" and "used".

## Player mental model and learnability

- **Prerequisites:** the player knows inventory is a set of lots with quantities and that a product can be worth more than its raw material.
- **Likely misconception:** processing copies the source into a product. The shrinking source row and the reconciliation strip must show a transfer, not a copy.
- **First success:** one batch where the source goes down, the product goes up and the cost posts, all on one screen.
- **Teaching order:** source -> process -> reconcile -> sell the product -> a second enterprise consumes the output.
- **Safe practice:** Practice mode with a small batch on a cheap line, where an expiry is a lesson rather than a loss.

## Usability risks

- **Double-sale of source and product** - prevention: the sale picker labels lots and disables consumed sources; recovery: a mismatch is a reportable finding with the two lot ids.
- **A zero-quantity lot blocks a sale** - prevention: the residue filter shows empty lots; recovery: a cleanup action that removes only empty lots.
- **Output looks bigger than input** - prevention: capacity and yield ratio in the preview; recovery: a breakdown showing what stayed in the source lot.
- **Trust risk: cash posted differs from the sale ticket** - prevention: the ticket cites the register price and the ledger line; recovery: open the ledger entry from the ticket.

## Emotional experience and pacing

- **Before:** curiosity about what the raw stuff becomes.
- **During:** the tidy feeling of watching one pile turn into another with the numbers adding up.
- **After:** pride in a chain that adds value, plus confidence that nothing leaked.
- **Peak and ending:** the peak is the first premium sale of a processed lot; the ending is a season summary of value added over raw sales. Remove the nagging doubt about hidden duplicates.

## Juice and feedback moments

- **Batch processed** (level 2): the source row counts down and the product row counts up, linked by a static arrow; reduced motion: final values at once; sound: a soft pour, opt-in.
- **Reconciliation match** (level 1): the strip ticks all three columns with a quiet `Match`; reduced motion: static tick; sound: none.
- **Premium sale** (level 3): the sale ticket shows the grade and the premium over raw; reduced motion: static ticket; sound: a quiet register, opt-in.

## Open questions

- Should residues be auto-cleaned at night or always left to the player?
- How much of the yield ratio should be shown before the first processing - exact or a range?
- Is a digester or energy chain the right second hop for a student, or too abstract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Processing a batch decreases the source lot by the consumed quantity exactly once and creates one output lot.
- [ ] A consumed source lot cannot be sold again as raw product, and a processed lot cannot be reprocessed as its source.
- [ ] No zero-quantity lot remains sellable or blocks a sale; any residue is flagged with a cleanup action.
- [ ] The reconciliation strip shows source in, product out and cash/cost posted from engine values.

## Core dependencies (out of scope)

- Lot quantities, yield ratios, shelf life and settlement prices are engine-owned; the UI displays them and never recomputes them.
- The inventory ledger and the cash ledger are engine authorities; the receipt mirrors their postings.
- Residue cleanup rules (if any) are engine-owned; the UI may only request an action the engine exposes.
- Whether a processed lot is recognized as distinct from its source at sale time is an engine invariant; the UI can only label what the engine publishes.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The Processing desk is a generic record browser: it groups records by kind and shows a hint list (`processing-desk.tsx:139-152`, `:95-132`), but it does not present a line with source lots, capacity today and a "what this becomes" arrow.
  - The wizard preview stops at the lot's current fields; it never shows the source row shrinking or the product lot that will appear, so the "transfer not copy" lesson is not visible.
  - Capacity is only a warning when a field name matches capacity (`processing-plan.ts:160-176`); there is no daily-capacity readout with used and remaining.
  - Nothing reconciles a batch: no source-in, product-out, cash-posted columns from engine values. The only reconciliation in the product is the elevator ticket in the settlement desk (`ticket-reconcile.ts:40-70`).
  - The sale picker cannot tell a raw lot from a processed one, and it does not show provenance even though the protocol carries `provenanceLotId` (`protocol.ts:674`).
  - The inventory drawer has no residue filter and no clean-up action; a zero-quantity lot is hidden from sale by an engine-side filter (`observe-views.ts:868-871`) rather than shown and cleaned.
  - The processing desk's "Held / withdrawal" badge (`processing-desk.tsx:192-194`) is the only safety state; there is no expiry or shelf-life board.
  - The processing wizard picks the first matching action by sort order (`processing-batch-wizard.tsx:33-35`), so the player cannot see which of several lines will run or why one was chosen.
  - There is no AI-cockpit transformation summary; the evidence transcript is grouped by tool domain (`decision-trace.ts:166-254`), not by batch.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
