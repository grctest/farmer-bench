# Stage 2 — Lines

The agent must be able to buy a processing line and rely on the published yields, costs, prices and shelf-life bands when it plans a batch. `PROCESSING_LINES` is genuinely loaded by every engine path that matters — no dead-constant defect here — but the table is a hard-coded provisional register inside the engine rather than a catalog domain, so its numbers sit outside the project's schema validation, source register and calibration evidence chain.

## What works

- `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:26-123`) defines cheese, butter, canning, freezing and curing with `capitalCents`, `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `yieldRatio`, `shelfLifeDays`, `grade`, accepted raw inputs and `salePriceCentsPerKg`. It is read by four live production paths: `buildProcessingLine` (`value-added-processing.ts:272,275,278,299-306`), `processValueAddedBatch` (`:347,355,373,384,389-392,404,411,427`), `finishedGoodPriceCentsPerKg` (`:138-140`) and the tool-layer guard `isProcessingLineId` (`value-added-processing.ts:199-201` → `registry/value-added-processing.ts:29`). [[lat.md/crop-operations#Value-added processing]]
- `build_processing_line` is registered (`registry/value-added-processing.ts:20-37`), takes `kind`/`lineKind`, checks funds and the six-line cap, posts an `equipment`/`cash` ledger entry, and appends a `StructureState` with `resaleValueCents = capitalCents` (`value-added-processing.ts:267-335`). The line therefore counts in NAV (`src/farmbench/engine/scoring.ts:343-346`).
- `process_value_added_batch` is registered (`registry/value-added-processing.ts:42-62`), gates the raw input by alias, withdrawal status, per-day kg capacity and cash, consumes the raw lot through `consumeInventoryQuantity` (`value-added-processing.ts:353-417`), and mints a `processed_<kind>` lot graded from the profile (`:457-468`).
- Seed-1 probe: `build_processing_line {kind:'cheese'}` returned `OK` with id `VAL-cheese-0-1-1` and cost 9,000,000c from a 10,000,000c opening balance; `process_value_added_batch` on a 100 kg milk lot returned `OK`, cost 42,750c, and minted an 11 kg `processed_cheese` lot worth 93,500c (11 × 8,500c).

## What is broken or missing for an AI agent

- **F-02 — the published register is not catalog-backed.** The source comment at `value-added-processing.ts:19-25` states "`salePriceCentsPerKg` is a provisional finished-good price register: the product catalog has no `processed_*` rows yet." No `processed_cheese`/`processed_butter`/`processed_canning`/`processed_freezing`/`processed_curing` row exists under `src/farmbench/catalog/` or `docs/`, so the prices bypass `loadCatalogBundle`, `validateCatalogValue`, `PROVISIONAL_REGISTER`, `SOURCE_REGISTER` and the calibration bands ([[lat.md/catalog-domains#Schema and validation]], [[lat.md/validity#Calibration and performance]]). An agent cannot query a catalog for these prices or trust them to be validity-gated; the TS constant is the only authority.
- The shelf-life band is likewise fixed in the table (60/45/365/180/90 days at `value-added-processing.ts:34,47,60,83,106`). There is no catalog profile to rebalance without a source change, and `SHELF_LIFE_SPOILAGE_SHARE` (`:196`) is a single global 0.6 rather than a per-line band.
- Raw-lot reachability depends on a dairy herd + milking parlor (or a produce/meat kg lot). The live gate at `value-added-processing.ts:353-362` accepts only mapped ids, and `matchingWithdrawalActive` at `:363-367` blocks treated-source milk; the committed test stages both herd and parlor rather than acquiring them via tools (`tests/unit/tools/wave-a-value-added.test.ts:19-68`). [[lat.md/crops#Soil]] is not implicated; this is a tool-reachability evidence gap only.

## How to fix

1. Add `processed_*` rows (or a dedicated `value-added` catalog) carrying `salePriceCentsPerKg`, `yieldRatio`, `shelfLifeDays`, `labourMinutesPerKg`, `energyCentsPerKg` and `grade`, load them through `loadCatalogBundle`/`validateCatalogValue`, and have `PROCESSING_LINES` be derived from that catalog with the current numbers as the committed baseline.
2. Register the new domain in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` and add it to `B2_CALIBRATION_DOMAINS`/`CALIBRATION_BANDS` so finished-good prices are checked by the same validity gates as other prices.
3. Add a seeded tool-only regression that reaches a raw kg lot through public tools and then runs `build_processing_line` → `process_value_added_batch`, instead of staging the herd and parlor in state.

## Evidence

Source-verified: `src/farmbench/engine/value-added-processing.ts:19-26,34,47,60,83,106,138-140,199-201,267-335,347-468`; `src/farmbench/tools/registry/value-added-processing.ts:20-62`; `src/farmbench/engine/scoring.ts:343-346`; `tests/unit/tools/wave-a-value-added.test.ts:19-68`. Catalog absence verified by searching `src/farmbench/catalog*` and `docs/` for all five `processed_*` ids (no matches). `--seed 1` probe figures above. Probe availability caveat: see F-10.
