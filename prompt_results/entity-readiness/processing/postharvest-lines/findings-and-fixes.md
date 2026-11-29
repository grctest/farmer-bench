# Findings and fixes — postharvest lines (re-run against current source)

Verdict: Partially functional. Technical support: source-present with four source-verified gaps; economics not verifiable by source alone. All findings are **source-verified** unless labeled. Seed 7, `standard`, default opening with no line installed, 365-day horizon; no runtime success claimed.

## PH-01 — Packhouse premium capitalized without a balancing ledger entry [High]

- **Evidence**: `engine/postharvest.ts#processHarvestLot` computes `processedValue = valuePerKg × keptKg × (1 + valuePremiumPct/100)` (`:462-465`) and stamps it on the graded lot (`:489-505`); the only `postLedgerEntry` debits `labor`/`utilities` and credits `cash` by `costCents` (`:521-530`). `engine/scoring.ts#computeNav` prices inventory from `lot.valueCents` (`:540-542`), so NAV rises by `premiumCents` with no inventory/income leg. No cash is minted.
- **Impact**: trial balance and NAV diverge on every pass — an unposted paper gain.
- **Exact fix**: in `engine/postharvest.ts#processHarvestLot`, add a `debit: inventory / credit: other_income` pair for `premiumCents` to the existing `postLedgerEntry` (`:521`).
- **Positive regression**: after one pass, ledger `inventory` equals the sum of inventory lot values and the balance sheet reconciles.
- **Negative regression**: a rejected pass (`INSUFFICIENT_FUNDS`/`CAPACITY_EXCEEDED`) posts neither cost nor premium.

## PH-02 — Non-flower raw quality never feeds the stamped grade [Medium]

- **Evidence**: all four profiles hard-code `grade: 'A'` (`engine/postharvest.ts:47,58,69,80`); `processHarvestLot` sets `grade: flowerLot ? (lot.grade ?? storageQuality?.flowerQuality?.grade ?? 'florist_c') : profile.grade` (`:495-497`) without reading crop-quality state for non-flower lots.
- **Impact**: an inferior raw lot receives the same `A` label; the grade premium is decoupled from persisted quality. Caller labels still cannot forge a grade.
- **Exact fix**: derive non-flower `grade` from `lot.storageQuality`/`engine/crop-quality.ts` in `engine/postharvest.ts#processHarvestLot`, keeping `profile.grade` as fallback only.
- **Positive regression**: two lots with different persisted quality yield different graded grades and register prices.
- **Negative regression**: a caller-supplied `grade` argument remains ignored and cannot upgrade a low-quality lot.

## PH-03 — No duplicate-batch guard on a repeat raw-lot pass [Medium]

- **Evidence**: `processValueAddedBatch` rejects a repeat on a source lineage with `DUPLICATE_BATCH` (`engine/value-added-processing.ts:602-605`); `processHarvestLot` instead mints a suffixed `<lot>-GRADED-…-n` id (`:476-484`) and `GradedLotState` (`:122-127`) has no `sourceLotId`.
- **Impact**: a second pass over a still-live raw lot mints a second graded lot and posts a second labour/energy charge. Quantity stays bounded by consumed raw units, so no mass is double-minted.
- **Exact fix**: add `sourceLotId` to `GradedLotState` and reject a repeat while the earlier graded output still has positive quantity, with code `DUPLICATE_BATCH`.
- **Positive regression**: an immediate second pass returns `DUPLICATE_BATCH` with unchanged cash, inventory and capacity counters.
- **Negative regression**: after the first graded lot is fully sold, reprocessing the remainder succeeds with a new unique id.

## PH-04 — Prompt's build/price authority is stale [Low]

- **Evidence**: postharvest lines are built by `buildPostharvestLine` (`engine/postharvest.ts:320-395`) via `build_postharvest_line` (`tools/registry/crop-animal-expansion.ts:68-93`), not `buildProcessingLine`. Price is the per-line register `PROCESSING_LINES[kind].salePriceCentsPerKg` for `processed_*` (`engine/value-added-processing.ts:195-203`); graded crop lots price from `gradedLotPriceCentsPerKg = round(valueCents/quantity)` (`:314-322`) capped by `settledLotPriceCents`.
- **Impact**: an agent following "grade-dependent ¢/kg" expects a per-grade register that does not exist; settlement is caller-proof regardless.
- **Exact fix**: documentation-only — restate authority as "line register for `processed_*`; booked-value/grade-adjusted quote for `-GRADED`".
- **Positive regression**: caller `priceCents`/`grade` at `sell_direct` appears in `ignoredArgs` (`market-channels.ts:691-699`).
- **Negative regression**: expired/withdrawn lots are rejected with `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` despite caller labels.

## Now-fixed / resolved (verified against current source)

Night spoilage callers both live; caps 8 vs 6 distinct; `get_postharvest_status` discloses capacity and age; all outlets are caller-proof. The `packaged` shelf-life bonus added in `value-added-processing.ts` is unreachable from its tool (tracked as VF4 in the processing-line packs).

## Non-findings / verified-correct boundaries

`POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is the age window; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` is the dated life. `pruneProcessedDays` is the single writer of `processedKg`. No dispatcher was run; runtime success is not claimed.
