# Findings and fixes — postharvest lines (current source)

Severity-ranked. All claims **source-verified** against current `src/farmbench` unless labeled otherwise. Frame: seed 7, `standard`, default opening with no line installed, 365-day horizon; no runtime success claimed.

## PH-01 — Packhouse premium capitalized without a balancing ledger entry [High]

- **Evidence**: `engine/postharvest.ts#processHarvestLot` computes `processedValue = valuePerKg × keptKg × (1 + valuePremiumPct/100)` (`:461-464`) and stamps it on the graded lot (`:488-505`); the only `postLedgerEntry` debits `labor`/`utilities` and credits `cash` by `costCents` (`:520-529`). `engine/scoring.ts#computeNav` prices inventory from lot values, so NAV rises by `premiumCents` with no inventory/income leg.
- **Impact**: trial balance and NAV diverge on every pass; an unposted paper gain. No cash is minted.
- **Exact fix**: in `engine/postharvest.ts#processHarvestLot`, add a `debit: inventory / credit: other_income` pair for `premiumCents` to the existing `postLedgerEntry` (`:520`).
- **Positive regression**: after one pass, ledger `inventory` equals the sum of inventory lot values and `get_balance_sheet` reconciles.
- **Negative regression**: a rejected pass (`INSUFFICIENT_FUNDS`/`CAPACITY_EXCEEDED`) posts neither cost nor premium.

## PH-02 — Non-flower raw quality never feeds the stamped grade [Medium]

- **Evidence**: all four profiles hard-code `grade: 'A'` (`engine/postharvest.ts:46,57,68,79`); `processHarvestLot` sets `grade: flowerLot ? (lot.grade ?? storageQuality?.flowerQuality?.grade ?? 'florist_c') : profile.grade` (`:494-496`) without reading crop-quality state for non-flower lots.
- **Impact**: an inferior raw lot receives the same `A` label; the grade premium is decoupled from persisted quality. Caller labels still cannot forge a grade.
- **Exact fix**: derive non-flower `grade` from `lot.storageQuality`/`engine/crop-quality.ts` in `engine/postharvest.ts#processHarvestLot`, keeping `profile.grade` as fallback only.
- **Positive regression**: two lots with different persisted quality yield different graded grades and register prices.
- **Negative regression**: a caller-supplied `grade` argument remains ignored and cannot upgrade a low-quality lot.

## PH-03 — No duplicate-batch guard on a repeat raw-lot pass [Medium]

- **Evidence**: `processValueAddedBatch` rejects a live source with `DUPLICATE_BATCH` (`engine/value-added-processing.ts:594-597`); `processHarvestLot` instead mints a suffixed `<lot>-GRADED-…-n` id (`:475-483`) and `GradedLotState` (`:121-126`) has no `sourceLotId`.
- **Impact**: a second pass over a still-live raw lot mints a second graded lot and posts a second labour/energy charge. Quantity stays bounded by consumed raw units, so no mass is double-minted.
- **Exact fix**: add `sourceLotId` to `GradedLotState` and reject a repeat while the earlier graded output still has positive quantity, with code `DUPLICATE_BATCH`.
- **Positive regression**: an immediate second pass returns `DUPLICATE_BATCH` with unchanged cash, inventory and capacity counters.
- **Negative regression**: after the first graded lot is fully sold, reprocessing the remainder succeeds with a new unique id.

## PH-04 — Prompt's build/price authority is stale [Low]

- **Evidence**: postharvest lines are built by `buildPostharvestLine` (`engine/postharvest.ts:320`) via `build_postharvest_line` (`tools/registry/crop-animal-expansion.ts:68-93`), not `buildProcessingLine`. Price is the per-line register `PROCESSING_LINES[kind].salePriceCentsPerKg` (`engine/value-added-processing.ts:195-203`) for `processed_*`; graded crop lots price from `gradedLotPriceCentsPerKg = round(valueCents/quantity)` (`:314-320`) capped by `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`).
- **Impact**: an agent following "grade-dependent ¢/kg" expects a per-grade register that does not exist; settlement is caller-proof regardless.
- **Exact fix**: documentation-only — restate authority as "line register for `processed_*`; booked-value/grade-adjusted quote for `-GRADED`".
- **Positive regression**: caller `priceCents`/`grade` at `sell_direct` appears in `ignoredArgs` (`tools/registry/market-channels.ts:689-699`).
- **Negative regression**: expired/withdrawn lots are rejected with `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` despite caller labels.

## Now-fixed / resolved since the prompt was written

- Night spoilage: **both** `advanceProcessingNight` and `advancePostharvestNight` have live callers (`engine/labor-system.ts:691-692`); the prompt's single-helper claim is resolved.
- `MAX_POSTHARVEST_LINES = 8` is distinct from `MAX_PROCESSING_LINES = 6`; both guards precede ledger writes.
- `get_postharvest_status` discloses remaining capacity and graded-lot age (`tools/registry/crop-animal-expansion.ts:129-181`).
- All sale outlets call `finishedGoodPriceCentsPerKg`/`finishedGoodSaleGate`; caller price keys are ignored.

## Non-findings / verified-correct boundaries

`POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is the age window; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` is the dated life. `pruneProcessedDays` is the single writer of `processedKg` (`:262-289`). No dispatcher was run; runtime success is not claimed.
