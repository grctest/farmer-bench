# Output feeds enterprise - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/09-output-feeds-enterprise-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The value-added chain is real and well projected: lines publish daily capacity, yield ratio, shelf life and register price; batches publish source lot, output lot, processed kg, grade and expiry; finished goods publish quantity, unit and value (`src/_elysia/app/src/protocol.ts:3005-3084`). The Processing desk renders capacity used, source lots, aging clocks, spoiled batches and salvage value (`src/_astro/src/components/game/processing-desk.tsx:159-181, 310-390`), and the batch wizard bounds the quantity by lot and remaining capacity and labels its preview an estimate (`src/_astro/src/components/game/processing-batch-wizard.tsx:73-120, 240-274`). What the prompt asks for is the transfer proof: no reconciliation strip showing source in / product out / cash posted, no lot picker marking consumed sources unavailable, no in-dialog receipt with the batch id, no zero-quantity residue handling and no view of a second consumer such as digestate or energy.

## What the prompt asks for

- **Mint once:** a processed output is created exactly once from a source lot.
- **Consume once:** the source lot is decremented exactly once and cannot be processed again.
- **Settle once:** the output is sold or consumed once, with one cash or inventory posting.
- **No double-sale:** the processed product cannot also be sold as the original lot.
- **No zero-quantity residue:** processing leaves no unsellable empty lot blocking sales.
- **Reconcilable inventory:** source in, product out and cash posted on one screen.
- **Surfaces:** Processing card, reconciliation strip, Inventory drawer with residue filter, sale lot picker, journal.
- **Feedback:** preview states kg in, expected kg out (estimate), labour/energy cost and shelf life; receipt fills the reconciliation strip.
- **Accessibility:** units with tabular figures, raw-vs-processed as a word, text verdict "Match / Mismatch", 360 px stacked strip, 44 px lot rows.
- **Progression:** one line -> reconciliation -> a second consumer -> grades and shelf life -> season comparison.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lines with capacity, yield, shelf life and price | yes | partial | partial | `ProcessingLineView` (`src/_elysia/app/src/protocol.ts:3005-3019`); line cards show used/total kg and remaining (`src/_astro/src/components/game/processing-desk.tsx:310-390`) |
| Source lot rows with quantity and quality | partial | partial | partial | `processingInputs` feeds a planned-lot list (`src/_astro/src/components/game/processing-desk.tsx:409-462`); no raw-vs-processed label in the sale picker |
| Source-decrement / output-created proof | no | no | no | Batches publish `sourceLotId`, `outputLotId` and `processedKg` (`src/_elysia/app/src/protocol.ts:3022-3040`), but no view shows the decrement beside the creation |
| Reconciliation strip with Match/Mismatch | no | no | no | The desk says "processing is not published, so no was/now pair is shown" (`src/_astro/src/components/game/processing-desk.tsx:687`); no three-column strip exists |
| Expected output labelled estimate | yes | partial | partial | The wizard's preview panel uses `state="estimate"` (`src/_astro/src/components/game/processing-batch-wizard.tsx:240-274`); yield ratio is published (`src/_elysia/app/src/protocol.ts:3013`) |
| Bounded batch quantity with unit and default | yes | partial | partial | Quantity is capped by lot and remaining capacity with a kg unit (`src/_astro/src/components/game/processing-batch-wizard.tsx:73-120, 320-355`) |
| Lot picker marks consumed lots unavailable | no | no | no | Lots come from `processingInputs` (`src/_astro/src/components/game/processing-desk.tsx:325, 729`); no consumed-state marker exists |
| In-dialog receipt with batch id and filled strip | no | no | no | Generic receipt over settled details (`src/_astro/src/components/game/action-dialog.tsx:984-1012, 1043-1090`) |
| Shelf-life date and spoiled/salvage handling | yes | no | partial | AgingClock and BatchCard show days to expiry, spoiled state and salvage value (`src/_astro/src/components/game/processing-desk.tsx:159-181, 200-280`) |
| Zero-quantity residue filter and cleanup | no | no | no | No residue concept is projected; finished goods list lots with quantity (`src/_elysia/app/src/protocol.ts:3042-3055`) |
| Double-sale finding | partial | no | partial | `FindingsCard` can hold a finding (`src/_astro/src/components/game/integrity-desk.tsx:1153-1212`), not wired to lot duplication |
| Second consumer (digestate / field-to-energy) | no | no | no | No digestate or energy chain view exists in the Processing desk (`processing-desk.tsx:729-943`) |
| Sale picker labels raw vs processed | partial | no | no | Finished goods carry `grade` and `sourceLotId` (`src/_elysia/app/src/protocol.ts:3043-3054`); no sale picker label is drawn from them |
| Empty state | yes | no | no | "No processing lines built - build one from the quick actions..." (`src/_astro/src/components/game/processing-desk.tsx:768-771`) |
| 360 px strip and 44 px lot rows | no | no | no | The desk uses wide tables and small buttons (`processing-desk.tsx:512-608`) |

## Gaps

- **[Critical] No reconciliation strip.** The prompt's single-screen proof - source in, product out, cash/cost posted - does not exist. The desk explicitly notes that no was/now pair is published (`processing-desk.tsx:687`), and the receipt stage reduces details to top-level primitives (`action-dialog.tsx:984-1012`).
- **[Critical] Consumed sources are not marked unavailable.** `processingInputs` lists lots (`processing-desk.tsx:325`), but a lot already used in a batch is not labelled, so a player cannot see why reprocessing it fails until the engine refuses.
- **[High] No in-dialog process receipt.** The wizard ends on a Review step (`processing-batch-wizard.tsx:290-318`) and then opens the generic form; the receipt (`action-dialog.tsx:1043-1090`) carries no batch id, output lot or labour line.
- **[High] No residue handling.** `FinishedGoodView` has quantity but no zero-quantity concept (`protocol.ts:3042-3055`), so an empty lot cannot be flagged or cleaned up.
- **[High] No second consumer view.** The desk covers canning/freezing and a packhouse (`processing-desk.tsx:729-943`), but digestate and field-to-energy are absent as player-visible chains.
- **[Medium] Raw vs processed is not a sale-picker label.** Grades and source ids are published (`protocol.ts:3049-3051`) but not surfaced where a player picks a lot to sell, leaving double-sale protection to the engine alone.
- **[Medium] No double-sale finding path.** `FindingsCard` exists (`integrity-desk.tsx:1153-1212`) but is not wired to lot duplication.
- **[Medium] The plan is not a booking.** The desk says "A plan, not a booking: the engine caps each batch at the line's..." (`processing-desk.tsx:462`), so a planned kg figure can be mistaken for a committed transfer.

## Proposed UX

- **Processing card with a reconciliation strip.** Keep the line cards (`processing-desk.tsx:310-390`) and add a three-column strip beneath: Source in (lot reference, kg before -> after), Product out (lot reference, batch id, expected kg labelled estimate) and Cash/cost posted (labour, energy, shelf-life date), with a text verdict "Match" or "Mismatch: 40 kg unaccounted". Every value comes from the engine; the client never recomputes a yield.
- **Lot picker with availability states.** Reuse the wizard's lot list (`processing-batch-wizard.tsx:191-238`) but mark consumed lots "used in a batch on day 40" and exclude them from sale. The acceptance test for consumed-source invisibility becomes a UI state, not a late failure.
- **In-dialog receipt.** Extend the receipt stage (`action-dialog.tsx:1043-1090`) with the filled reconciliation strip, the batch id, the output lot and "Process another" / "Sell it" actions, so the transfer story ends on the same screen.
- **Residue filter and cleanup.** Add a "Hide empty lots" control to the Inventory drawer and flag any zero-quantity lot with a Clean up action that removes only empty lots. The current finished-lots view has no such filter (`protocol.ts:3042-3055`).
- **Sale flow labels.** In the sale picker, label each lot raw or processed with its price basis, and refuse a consumed source with the reason and a pointer to the product lot.
- **Second hop.** Where the engine publishes digestate or field-to-energy results, show them as a second link in the chain view with the same reconciliation strip; where it does not, say "This chain is not published in this season" rather than drawing an empty card.
- **Finding path.** Wire a mismatch or double-sale to `FindingsCard` with a report action that yields a reference (`integrity-desk.tsx:1153-1212`); today Report is clipboard-only (`integrity-desk.tsx:1298-1305`).
- **Plain copy and empty state.** "made" and "used", never "mint"; keep "Nothing to process. Raw lots appear here after harvest or collection."

## Data and server needs

- Keep `ValueAddedDeskView` as the source (`protocol.ts:3072-3084`); add `sourceKgBefore`, `sourceKgAfter`, `outputKgSettled`, `costCents`, `ledgerLineId` and `match: boolean` per batch for the strip.
- The lot picker needs `consumed: boolean`, `consumedDay` and `availableForSale` on each source lot; these are not in the current view (`protocol.ts:3042-3055`).
- The process receipt needs nested settled detail lines; `receiptLinesFromDetails` currently flattens top-level primitives (`action-dialog.tsx:984-1012`).
- Zero-quantity residue and cleanup need an engine-exposed flag and action; none exists in the projection (`protocol.ts:3042-3055`).
- Digestate and field-to-energy postings must be published by the engine; the UI cannot infer a second hop.
- Yield ratios, shelf life, grades and settlement prices are engine-owned (`protocol.ts:3005-3070`); the wizard's `batchPreview` is a client estimate labelled as such (`processing-batch-wizard.tsx:240-274`).
- Redaction: lot and batch ids are internal; show a short reference plus the product name and grade, never a raw id as the accessible name.

## Accessibility

- Quantities use units (kg, L, lb) with `tabular-nums`; the desk already formats kg and days (`processing-desk.tsx:48-49`). The raw-vs-processed distinction is a word, not a colour.
- The reconciliation strip has a text verdict, "Match" or "Mismatch: 40 kg unaccounted", matching what a screen reader hears; no strip exists today.
- Keyboard: lot rows are a single-select list navigable with arrows, Enter opens the batch form, the preview is announced before confirm, and Escape returns focus to the selected lot. Today lots are buttons in a list (`processing-batch-wizard.tsx:206-238`) with no arrow navigation.
- Reduced motion: the arrow between source and product is static and lot counts snap; juice stays at level 1-2 in Guided Farm and below elsewhere (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "mint" never appears; the player reads "made" and "used".
- At 360 px the three strip columns stack without overflow, lot rows and confirm are 44 px targets, and axe is clean on the card and sale flow. The current desk uses wide tables (`processing-desk.tsx:512-608`). Axe cleanliness is `unverified static` until run.
- Names match visible content: "Process raw milk, 200 kg, expected cheese 180 kg estimate" rather than a bare lot id.

## Player mental model and learnability

- **Prerequisites:** the student knows inventory is a set of lots with quantities; the Processing desk's lot rows teach that (`processing-desk.tsx:409-462`).
- **Likely misconception:** processing copies the source into a product. The shrinking source row and the reconciliation strip are the correction; today the source decrement is not visible next to the creation.
- **First success:** one batch where the source goes down, the product goes up and the cost posts, all on one screen.
- **Teaching order:** source -> process -> reconcile -> sell product -> second consumer.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a small batch on a cheap line; no such scenario exists.

## Usability risks

- **Double-sale of source and product** - prevention: label lots and refuse consumed sources in the picker; recovery: a reconciliation mismatch filed as a finding. Today only engine refusal exists.
- **A zero-quantity lot blocks a sale** - prevention: residue filter flags empty lots; recovery: Clean up removes only empty lots. No filter exists.
- **Output looks bigger than input** - prevention: yield ratio and capacity in the preview (`processing-batch-wizard.tsx:240-274`); recovery: a breakdown showing leftovers in the source lot.
- **Trust risk: cash posted differs from the sale ticket** - prevention: the ticket cites register price and ledger line (`protocol.ts:3051-3054`); recovery: open the ledger entry.
- **A consumed source appears in the picker and fails late** - prevention: mark it unavailable with "used in a batch on day 40"; recovery: the refusal points to the product lot.
- **A planned kg figure looks committed** - prevention: label it a plan with a "not a booking" note; recovery: the receipt shows the settled amount. The desk already has the note (`processing-desk.tsx:462`).

## Emotional experience and pacing

- **Before:** curiosity about what the raw stuff becomes; the card shows capacity and shelf life.
- **During:** the tidy feeling of watching one pile turn into another; the preview is an estimate, the receipt is settled.
- **After:** pride in a chain that adds value, plus confidence nothing leaked.
- **Peak and ending:** the peak is the first premium sale of a processed lot; the ending is a season summary showing value added over raw sales. Remove the nagging doubt about hidden duplicates.
- **Today:** without a reconciliation strip, the ending is an act of faith in the engine rather than an observed match.

## Juice and feedback moments

- **Batch processed** (level 2): the source row counts down and the product row counts up with a static arrow; reduced motion: instant final values; sound: soft pour, opt-in.
- **Reconciliation match** (level 1): the strip ticks all three columns with a quiet "Match"; reduced motion: static tick; sound: none.
- **Premium sale** (level 3): the sale ticket shows the grade and premium over raw; reduced motion: static ticket; sound: quiet register, opt-in. Manual/AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- Should residues be auto-cleaned at night or always left to the player? No cleanup rule is projected (`protocol.ts:3042-3055`).
- How much of the yield ratio should be shown before the first processing - exact or a range? The view publishes a single `yieldRatio` (`protocol.ts:3013`).
- Is a digester or energy chain the right second hop for a student, or too abstract? No such chain is present today (`processing-desk.tsx:729-943`).
- Would a reconciliation strip on the desk be enough, or must it also appear in the sale flow for every processed lot?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - lot ids are printed (`processing-batch-wizard.tsx:206-238`; `processing-desk.tsx:454`), no "mint" jargon.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Partial** - the wizard has a labelled estimate and Review step (`processing-batch-wizard.tsx:240-318`), no settled reconciliation.
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no process receipt with batch id.
- [ ] Processing decreases the source exactly once and creates one output lot. **Unmet on the surface** - no before/after strip (`processing-desk.tsx:687`).
- [ ] A consumed source cannot be sold again and a processed lot cannot be reprocessed as its source. **Unmet on the surface** - no availability marker.
- [ ] No zero-quantity lot remains sellable or blocks a sale. **Unmet** - no residue filter.
- [ ] The strip shows source in, product out and cash/cost from engine values. **Unmet**.
- [ ] Batch quantity is bounded, unit-labelled, defaulted; lot is a picker marking consumed lots unavailable. **Partial** - quantity is bounded (`processing-batch-wizard.tsx:73-120`), availability is not.
- [ ] Review shows source before -> after, product estimate, cost and shelf life; receipt appears in-dialog. **Unmet** - generic receipt (`action-dialog.tsx:1043-1090`).
- [ ] At 360 px the strip stacks without overflow, targets are 44 px and axe is clean. **Unmet** - wide tables (`processing-desk.tsx:512-608`).
- [ ] A double-sale or mismatch becomes a finding with a reference. **Unmet** - Report is clipboard-only (`integrity-desk.tsx:1298-1305`).
- [ ] A test would fail if one process call created two output lots. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Lot quantities, yield ratios, shelf life and settlement prices are engine-owned; the UI displays them and never recomputes them (`protocol.ts:3005-3070`).
- The inventory and cash ledgers are engine authorities; the receipt mirrors their postings.
- Residue cleanup rules, digestate and field-to-energy are engine-owned; the UI may only request an action the engine exposes.
- Source decrement, consumed-state and nested receipt lines must be published before the strip and picker can be honest (`protocol.ts:3022-3055`; `action-dialog.tsx:984-1012`).
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
