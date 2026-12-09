# The value-added processing + direct-marketing farmer

## Verdict
**Playable with manual fallback.** Processing lines, batches and inventory lots are id-bearing state records, so the defining `process_*` calls now have line and lot pickers (kinds `line`, `batch`, `lot`) or text entry, and every available processing/marketing tool is in the More Tools index and Manual. What is missing is the processing and direct-channel surface, not an unreachable action.

## Player loop
Source raw milk, meat or crop lots, build a processing or postharvest line, process batches within daily capacity, watch shelf life and spoilage, sell finished goods direct/CSA/food-hub or through specialty contracts, file the required documents, and collect receivables.

## Required actions
- Orientation: `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations`.
- Raw supply: `harvest_field` or `manage_livestock` (`collect`, `unit:kg`), `store_grain`, `manage_storage`.
- Capital: `build_postharvest_line`, `build_processing_line`.
- Processing: `process_harvest_lot`, `process_value_added_batch`.
- Shelf life: Night processing advance, `dispose_expired_finished_good`.
- Marketing: `sell_direct`, `sell_product`, `sign_marketing_contract`, `place_limit_order`, `sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot`, `settle_specialty_contract`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Entity options now come from the full records walk plus the fixed lists (`entity-options.ts:41-98`). Processing lines under `valueAdded.lines` become kind `line` → `LineId`/`line_id`, batches become `batch`, and inventory lots are kind `lot` → `LotId`/`lot_id` (with `inventoryLotId`/`sourceLotId` aliased to it at `entity-options.ts:95-97`). Every available tool is also a specialist action (`action-catalog.ts:624-640`), and More Tools indexes them all (`GameScreen.tsx:816-824`).

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Value-added / postharvest / obligations status | Partial - specialist read actions | Yes - output to Inbox | Generic job only | No line or shelf-life card |
| Raw supply (harvest or collect kg) | Partial - generic harvest/collect | Yes | Generic job only | Raw lots are in Records, but nothing links supply to processing |
| Build postharvest / processing line | Partial - specialist dialog | Yes - kind field, full schema | Generic job only | No capacity or cost preview |
| Process harvest lot | Partial - line/lot pickers | Yes - line and lot pickers | Generic job only | No yield or grade preview |
| Process value-added batch | Partial - line/lot pickers | Yes | Generic job only | No batch queue |
| Shelf life / spoilage / disposal | Partial - status read; lot picker for disposal | Yes | Generic job only | Spoilage not visible before sale |
| Sell direct / finished goods | Partial - Sell product or specialist `sell_direct` | Yes | Generic job only | No channel capacity or standing |
| Specialty contract / documents / isolation / sample / settle | Partial - specialist actions | Partial - `contractId` only when a `contract` record exists | Generic job only | No contract case view |

## Critical gaps
1. **No processing dashboard.** Line capacity/condition, batch queue, shelf life, spoiled lots and expected revenue exist only in `get_value_added_status` output rendered as Inbox text.
2. **No direct-channel view.** CSA/food-hub capacity and standing are not displayed, and `sell_direct` has no dedicated form.
3. **Ids are matched by record kind, not argument name.** `lineId` works because lines are stored under `lines`, but a differently named id (`offeringId`, or `contractId` for a specialty contract stored under another key) gets a picker only if a matching kind exists; otherwise it is free text (`schema-form.tsx:732-754`) and Manual's stage gate may still refuse it when required (`tool-schema.ts:106-108`).
4. **No finished-good sale gate display.** Spoilage, withdrawal and traceability state are not shown before submission; F10-01 is additionally a core gate defect.
5. **Guided has no value-added chore.** All processing and marketing is a generic specialist action rather than a purpose-built flow.
6. **The Shop is reachable but not processing-aware.** Seeds is the only category filter and the inputs tab lists all products (`shop-dialog.tsx:64-73`), so there is no packaging or processing-supplies view.
7. **The records directory is bounded.** At 800 records, depth 8 and 200 per array (`records.ts:10-13`), a large inventory can truncate later lots.
8. **Seed entry exists, opening scenarios do not.** New Farm accepts Seed, Blind seed and Horizon, but there is no ruleset or opening-scenario selector (`GameScreen.tsx:542-569`; `protocol.ts:516-531`).

## Recommended UX
- Add a **Value-added** card: lines with kind/capacity/condition, raw lots available, batch queue, finished lots with shelf life, grade, price and expected revenue, and a Dispose action.
- Map record kinds to argument names (not only kind-derived names) so line, batch, offering and contract ids are always pickable; keep the text field as fallback.
- Render `get_value_added_status`, `get_postharvest_status` and obligations as structured panels instead of Inbox prose.
- Add Guided chores: Build line, Process batch, Sell direct, Sign specialty contract, File document, Sample lot, Settle contract.
- Add a direct-channel panel with capacity, standing and delivery windows, plus a shelf-life alert that offers disposal before a sale gate rejects.
- Show the finished-good sale gate (spoilage, withdrawal, traceability) in the sale dialog.
- Add processing/packaging filters to the Shop and an opening-scenario control to New Farm.

## Priority
P2 - the persona is manually playable; the remaining work is dashboarding, naming coverage and channel UX.

## Acceptance script
1. Start a fixed-seed 365-day session with a milking herd or a harvestable crop.
2. Collect milk in kg or harvest a crop lot; confirm the raw lot appears in Records (kind `lot`) and as a lot picker.
3. Build a cheese processing line; confirm it appears in Records as kind `line`.
4. Process the raw lot into a finished batch from the line and lot pickers.
5. Confirm the finished lot appears in Records and the batch id in the status output.
6. Sell the finished lot direct; confirm cash and receivables post once.
7. Sign a specialty contract, file a document, sample and settle it; confirm which ids are pickers and which are typed.
8. Confirm a spoiled lot is blocked from every outlet (including specialty); if not, that is core F10-01.

## Core dependencies (out of scope)
- None of the named processing or marketing tools is missing: `build_processing_line`, `process_value_added_batch`, `build_postharvest_line`, `process_harvest_lot`, `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot` and `settle_specialty_contract` are registered.
- F10-01 (the specialty outlet sells a spoiled `processed_*` lot because it checks only `finishedGoodSaleGate`) is core sale-gate work; the UI should still surface spoilage before sale.

## Post-pass update
- **What changed:** The first pass said `lineId` and `lotId` had no entity lists and that the Shop was unreachable. The frontend now exposes line/batch/lot records through the records directory, maps them into entity options, renders entity fields instead of hiding them, indexes every available tool in More Tools, wires the Shop, and accepts seed entry. The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no processing dashboard or direct-channel panel; record-kind-to-argument-name mapping is incomplete; no Guided value-added chores; no sale-gate display; Shop has no processing/packaging view.
- **What still blocks it, core dependencies:** F10-01 specialty outlet spoilage gate. No core tool is missing.
