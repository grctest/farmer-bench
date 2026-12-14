# Value-added processing + direct marketing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a student can find a Guided batch wizard, a Processing desk and generic sale actions, but there are no line cards, cooler strip, outlet comparison or promise checklist anywhere in the dashboard, and the engine's shelf-life, spoilage and per-line capacity state never reaches the client.

## What the prompt asks for

- Build a wash/pack or processing line (cheese, butter, canning, freezing, curing) with capacity, condition, cost and the recipe set it can run.
- Run raw-lot and value-added batches that consume real kg, respect capacity, carry chain-audit evidence and roll back cleanly on rejection.
- Own shelf life: every finished lot shows days remaining, storage condition and a spoilage state; nothing spoiled reaches a buyer.
- Sell where the margin is: compare direct, CSA, food-hub, specialty-contract and spot outlets on one lot with engine prices and itemized fees.
- Keep the promises that earn the premium: cleanout, refuge, identity preservation, samples and specialty documents as a dated checklist.
- Close the year with a recap reconciling raw cost, line capital, labour, energy, spoilage, channel friction, receivables and inventory.
- Before commitment show kg consumed, expected finished kg and grade, labour and energy, capacity after the run, shelf-life date and the outlet net.
- After commitment show a batch receipt (new lot id), updated capacity bar, a cooler tile and a plain-language journal line.
- Warn before loss: last shelf-life days, spoilage, line at capacity, a specialty window missing an IP document, standing below the channel minimum.
- Never hide spoilage even if an outlet would accept it, or blur a quoted price into a settled net.
- Progress a new player from one line/one lot/one direct sale to recipes, cooler and CSA roster, then specialty contracts and a year-end mix recap.
- Preserve inputs on every rejection and state the next valid action.
- Show crew, hours per batch and labour cost per line; automation as a machine card with a manual alternative.
- Accessibility: keyboard path desk -> line card -> builder -> confirm, no colour-only spoilage, units with tabular figures, cooler table view, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processing desk with records and details | partial | yes | partial | `processing-desk.tsx:139-145` badges, searchable record list, detail card and quick actions |
| Guided batch flow | partial | yes | no | `processing-desk.tsx:172-181` opens `processing-batch-wizard.tsx` (Input, Quantity, Review) |
| Batch preview naming yield and shelf life | partial | partial | no | `processingPlan` (`processing-plan.ts:112`) echoes engine fields matching `/yield\|output\|shelf\|expiry/` (`:34-38`); no labour, energy or capacity |
| Line cards with capacity and condition | no | partial | no | Lines exist only as generic records matched by `/line/` (`processing-desk.tsx:13-17`); no card, bar or service action |
| Cooler strip with days remaining and spoilage | no | no | no | `value-added-processing.ts` exposes `shelfLifeDays` and `spoiled`, but `observe.ts:2841-2844` publishes only `hasLines`, `lineCount`, `batchCount`, `batchesInFlight`, `spoiledBatches` |
| Outlet comparison on one lot | partial | partial | partial | `market-depth.tsx:52` `SaleableLots`, `:252` `BuyerBoard`, `:459` `MarketingSignals`; no direct/CSA/hub/specialty/spot cards |
| Sale ticket with premiums and fees | partial | partial | no | `grain-sale-wizard.tsx:76-82` `SettlementTicket` from `estimateSale`; fee bands only as a list in `market-depth.tsx` |
| Promise checklist (IP, cleanout, refuge, samples) | no | partial | no | No checklist component; chain audit is a record plus a `chain-audit` action (`action-catalog.ts:741-746`) |
| Spoilage or withdrawal blocking a sale | partial | partial | no | `SaleableLotView.phiViolated` shown as "PHI" (`market-depth.tsx:118-126`); `WITHDRAWAL_ACTIVE` is explained only after the fact (`language.ts:25`) |
| Disposal of a spoiled lot | partial | partial | no | `dispose` -> `collect_waste` (`action-catalog.ts:574-580`); not surfaced from a lot tile |
| Batch receipt and journal line | partial | partial | partial | `journal-panel.tsx` TurnsTab renders `TurnResultView` results generically; write entries live in localStorage (`language.ts:117-140`) |
| Warnings before loss | partial | partial | no | `StorageHints` (`storage-desk.tsx:152-204`) flags moisture, heat and hold; no processing-specific shelf-life alert |
| Crew, hours and labour per line | no | partial | no | `workforce-panel.tsx` lists workers; no per-line assignment or batch hours |
| Automation machine card | no | partial | no | `power-panel.tsx` exists; no cooler-controller or packing-line card in the Processing desk |
| Year-end product-mix recap | no | no | no | No recap screen; `day-recap-dialog.tsx` covers a single day only |
| Tutorial for the maker loop | no | no | no | `buildObjectives` (`tutorial.ts:70-105`) has plant, tend, harvest, sell and day 7 only |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `src/_astro/src/components/game/processing-desk.tsx` is a generic record browser: no line cards, no used/remaining capacity bar, no cooler strip and no market stall. `DeskViews.valueAdded` is `unknown` (`protocol.ts:949`) and is never read by the desk.
- `src/_astro/src/game/processing-plan.ts:112` can only echo engine fields it happens to find; it cannot show labour, energy, capacity remaining, shelf-life date or outlet net because `PreviewResult.details` carries bounded primitives only.
- There is no cooler component: `ProcessingBatchState.shelfLifeDays`, `spoiled`, `sourceLotId`, `outputLotId` and `withdrawalCheckedTick` exist (`value-added-processing.ts:724-1029`), but the client receives aggregate counts only (`observe.ts:2841-2844`).
- No outlet card exists. `GrainSaleWizard` has one generic channel list filtered by `/^sell_(spot|direct|product)$/` (`grain-sale-wizard.tsx:11`); specialty settlement is only a quick action (`action-catalog.ts:534-540`).
- No promise checklist: `certification-desk.tsx` shows certifications and audit deadlines, but there is no per-contract IP/cleanout/refuge/sample document list and no delivery-window linkage.
- No batch receipt surface: `journal-panel.tsx` TurnsTab renders results generically and InboxTab receives informational entries only; the localStorage journal (`language.ts:117-140`) is not part of the session record.
- `src/_astro/src/game/suggestions.ts:97-335` is crop/livestock first and never suggests "sell before spoilage" or "file the missing IP document".
- No year-end recap: `finance-desk.tsx` has a NAV breakdown, but no product-mix reconciliation of raw cost, line capital, labour, energy, spoilage and channel friction.
- `src/_astro/src/game/glossary.ts:18-423` lacks "yield ratio", "identity preservation" and "cleanout".

## Proposed UX

- **Processing desk header:** cash, today's capacity used across lines, raw kg waiting, finished kg in the cooler, oldest shelf-life badge and next contract window. Each value is a settled engine number or a labelled estimate.
- **Line cards:** name and id, kind, capacity per day with a used/remaining bar, condition, power and labour requirement, last run, and a Service button. A "Build line" card opens a wizard with kind, location and cash down.
- **Batch builder:** keep the three steps but replace the thin preview with a ticket: raw lot id and provenance, kg consumed, expected finished kg and grade, labour and energy charge, capacity remaining after the run, shelf-life date and the outlet net. Warnings appear inline before Review.
- **Cooler strip:** one tile per finished lot - product, kg, grade, days left, storage condition, spoilage badge. Sorted by days remaining, with a table-view toggle. Spoiled tiles stay visible, greyed, with the reason and a Dispose action.
- **Market stall:** five comparable cards on the selected lot (direct, CSA share, food hub, specialty contract, spot), each with eligibility, engine price, fees, capacity left and a net estimate. Ineligible outlets explain why (spoiled, withdrawal, standing).
- **Promise checklist:** per specialty contract, rows for cleanout, refuge, IP evidence, sample and delivery documents with due date, status and the lot they apply to. Missing rows link straight to the action that files them.
- **Batch receipt:** after a run, the new lot id, grade, shelf-life date and source lot, the capacity bar updated, and a journal line ("Ran your carrot lot into washed bunched carrots; labour and energy posted").
- **Primary flow:** Processing desk -> notice the oldest shelf-life badge -> pick a raw lot -> Guided batch -> quantity -> review ticket -> confirm -> receipt and cooler tile -> open the lot -> compare outlets -> sell -> settlement line in the journal.

## Data and server needs

- Type the `valueAdded` and `postharvest` desk slices (`protocol.ts:949-950`) as lines, batches, today's kg per line, capacity, condition, spoiled batches with reason and shelf-life days, and per-batch provenance (`sourceLotId`, `outputLotId`, `sourceHerdId`).
- Project `ProcessingBatchState` (`value-added-processing.ts`) and the postharvest view already built at `observe-views.ts:5043-5092` instead of the aggregate-only counts.
- Extend `PreviewResult.details` for processing batches with labour, energy, capacity remaining and shelf-life date; keep `changedSections`.
- Expose per-outlet eligibility and fee lines for direct, CSA, hub, specialty and spot; today only `SaleableLotView` and `BuyerStandingView` are typed.
- Add a `promises` projection per specialty contract (document, due day, status, linked lot) and surface chain-audit evidence.
- Write results should appear in `InboxEntryView` (or a `results` list on `SessionDetail`) rather than only in the localStorage journal.
- Keep `redactSeeds`; shelf life, spoilage and withdrawal must survive redaction.

## Accessibility

- Keyboard path: desk tab -> line card -> Guided batch -> lot list -> quantity -> Review -> confirm; `useFocusTrap` traps `action-dialog.tsx:64` and the office dialog, and focus returns to the invoking card on close.
- No colour-only spoilage: badge, icon and words ("Spoiled - 2 days past") on every cooler tile and outlet card.
- Units with tabular figures everywhere: kg, lb as a secondary line, dollars, hours, kWh; `formatValue` in `processing-desk.tsx` formats cents and kg but not hours or kWh.
- The cooler has a table view sorted by shelf life; the yield view has a text summary rather than a chart.
- Reduced motion: cooler-tile transitions and count-ups fall back to final numbers under `prefers-reduced-motion` (`juice.ts:8-14`).
- 8th-grade copy; "yield ratio", "identity preservation" and "cleanout" explained on first use through the glossary.

## Player mental model and learnability

- **Prerequisites:** raw goods can be sold as-is or transformed; a batch uses inputs and time; a price is not a net.
- **Likely misconception:** processing is free money. The first batch preview must show labour, energy, shrink and shelf life, with the margin line as the correction.
- **First success:** run one small batch and see a finished lot with its own id, grade and date appear in the cooler.
- **Teaching order:** raw lot -> one batch -> cooler and shelf life -> direct sale -> promise checklist -> specialty contract.
- **Safe practice:** practice mode with a small raw lot; a batch is previewable without committing; a direct sale is reversible only before settlement and the ticket says so.

## Usability risks

- **A batch is run on the wrong raw lot** - prevention: the Review header names lot id, product, kg and grade; recovery: cancel before confirm, or open the receipt to see exactly what was consumed.
- **Shelf life is forgotten until spoilage** - prevention: the cooler sorts by days remaining and the desk header shows the oldest date; recovery: an amber "sell or process today" card names the lot and outlet.
- **A specialty outlet is trusted to catch spoilage** - prevention: every outlet card shows the lot's spoilage state before the ticket, not only price; recovery: the UI blocks the sale and the journal explains why even where the engine gate is weaker.
- **Trust risk: a quoted premium is read as guaranteed** - prevention: the ticket marks the premium conditional on IP/cleanout evidence and shows it as an estimate until settlement; recovery: the settlement receipt reconciles each premium line.

## Emotional experience and pacing

- **Before:** maker's anticipation - raw lots on the bench, a clean line, the day's plan.
- **During:** focused, tactile attention on kg in, kg out, dates and a document due; the wizard should feel calm, not form-heavy.
- **After:** pride when the batch receipt and the sale ticket agree; a small pang when a lot is lost to spoilage.
- **Peak and ending:** the first specialty contract settled with all evidence is the peak; the year-end recap is the ending. Remove the feeling of clerical fog - every promise is one checklist, not a drawer of paper.

## Juice and feedback moments

- **Batch minted** (level 2): the finished lot slides into the cooler with its id and date, and yield counts to the settled kg; reduced motion: tile appears with final numbers and a brief highlight; sound: soft kitchen chime, opt-in.
- **Spoilage warning** (level 2): the cooler tile turns amber with days left and the action; reduced motion: static amber tile; sound: one low note, opt-in.
- **Specialty contract settled** (level 3): the premium line lights once, the checklist folds to all-clear, and net counts to the settled value; reduced motion: final ticket with the all-clear stamp; sound: quiet warm completion, opt-in.
- **Market day** (level 2): sold lots leave the stall and the day's total settles; reduced motion: final total; sound: soft market murmur, opt-in.

## Open questions

- How many recipes and line kinds can a student compare before the desk should collapse to a single "best next batch" suggestion?
- Is the cooler strip or the market stall the better place to teach shelf life - where the loss happens, or where the money is?
- Should direct channels have a named regular customer, or stay an abstract channel capacity?
- Does the engine publish per-batch margin, or only lot-level price, which would change what the batch ticket can honestly show?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A batch preview names the raw lot, kg consumed, expected finished kg, labour, energy, capacity and shelf-life date.
- [ ] The cooler shows days remaining for every finished lot, and a spoiled lot is visible with a reason and a disposal action.
- [ ] No outlet presents a spoiled or withdrawal-blocked lot as sellable, even where the outlet card is the first thing the player reads.
- [ ] Direct and specialty outlets are compared on the same lot with engine prices and itemized fees.
- [ ] The promise checklist shows each specialty document with its due date and the delivery window it protects.
- [ ] A rejected batch preserves the player's inputs and consumes nothing.
- [ ] A finished lot's provenance (source lots, line, batch id) is inspectable from the lot tile.

## Core dependencies (out of scope)

- Line capacity, yield ratios, finished-good pricing, spoilage haircuts and settlement are engine authority (`value-added-processing.ts`, `postharvest.ts`); the UI displays them and never recomputes them.
- Raw-lot provenance, integer kg quantities, unit conversion and Night spoilage are engine state the UI reads.
- Direct-channel capacity, specialty contract terms, IP/cleanout/refuge evidence and collection timing are engine rules; the UX assumes they arrive as structured results, not free text.
- Any value the engine does not publish (for example a condition-adjusted resale value for a line) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `src/_astro/src/components/game/processing-desk.tsx` is a generic record browser: no line cards, no used/remaining capacity bar, no cooler strip and no market stall. `DeskViews.valueAdded` is `unknown` (`protocol.ts:949`) and is never read by the desk.
  - `src/_astro/src/game/processing-plan.ts:112` can only echo engine fields it happens to find; it cannot show labour, energy, capacity remaining, shelf-life date or outlet net because `PreviewResult.details` carries bounded primitives only.
  - There is no cooler component: `ProcessingBatchState.shelfLifeDays`, `spoiled`, `sourceLotId`, `outputLotId` and `withdrawalCheckedTick` exist (`value-added-processing.ts:724-1029`), but the client receives aggregate counts only (`observe.ts:2841-2844`).
  - No outlet card exists. `GrainSaleWizard` has one generic channel list filtered by `/^sell_(spot|direct|product)$/` (`grain-sale-wizard.tsx:11`); specialty settlement is only a quick action (`action-catalog.ts:534-540`).
  - No promise checklist: `certification-desk.tsx` shows certifications and audit deadlines, but there is no per-contract IP/cleanout/refuge/sample document list and no delivery-window linkage.
  - No batch receipt surface: `journal-panel.tsx` TurnsTab renders results generically and InboxTab receives informational entries only; the localStorage journal (`language.ts:117-140`) is not part of the session record. - likely addressed - verify
  - `src/_astro/src/game/suggestions.ts:97-335` is crop/livestock first and never suggests "sell before spoilage" or "file the missing IP document".
  - No year-end recap: `finance-desk.tsx` has a NAV breakdown, but no product-mix reconciliation of raw cost, line capital, labour, energy, spoilage and channel friction.
  - `src/_astro/src/game/glossary.ts:18-423` lacks "yield ratio", "identity preservation" and "cleanout".
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
