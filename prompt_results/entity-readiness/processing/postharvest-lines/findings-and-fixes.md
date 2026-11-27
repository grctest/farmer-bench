# Findings and fixes — postharvest lines

Severity-ranked. All claims are **source-verified** against current `src/farmbench` unless marked otherwise. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard` ruleset, default opening with no postharvest line, 365-day horizon; no runtime success claimed.

## PH-01 — Packhouse premium is capitalized without a balancing ledger entry [High]

- **Evidence**: `engine/postharvest.ts#processHarvestLot` computes `processedValue = valuePerKg × keptKg × (1 + valuePremiumPct/100)` (lines 461–464) and writes it to the graded lot (lines 488–505), but the only `postLedgerEntry` debits `labor`/`utilities` and credits `cash` by `costCents` (lines 520–529). `engine/scoring.ts#computeNav` reads inventory lot values, so NAV rises by the premium while the ledger's inventory account does not.
- **Impact**: balance-sheet/ledger divergence on every postharvest pass; the premium is an unposted paper gain. No cash is minted, but state and ledger disagree.
- **Exact fix**: in `engine/postharvest.ts#processHarvestLot`, extend the existing `postLedgerEntry` with a `debit: inventory / credit: other_income` pair of `premiumCents` (the `revenueCents` already returned in `PostharvestResult.data`), so NAV and trial balance reconcile.
- **Positive regression**: after one pass, ledger `inventory` balance equals the sum of inventory lot values, and `get_balance_sheet` reconciles NAV to the trial balance.
- **Negative regression**: a rejected pass (no cash, no capacity) posts neither the cost nor the premium pair.

## PH-02 — Non-flower raw quality does not feed the graded grade [Medium]

- **Evidence**: all four profiles hard-code `grade: 'A'` (`engine/postharvest.ts:46,57,68,79`) and `processHarvestLot` sets `grade: flowerLot ? (lot.grade ?? storageQuality?.flowerQuality?.grade ?? 'florist_c') : profile.grade` (lines 494–496). No crop-quality field is read for non-flower lots.
- **Impact**: an inferior raw lot receives the same `A` label as a premium lot; the line's grade premium is decoupled from persisted quality. Caller labels still cannot forge a grade, so this is a fidelity gap, not a caller exploit.
- **Exact fix**: derive `grade` for all lots from `lot.storageQuality` / `engine/crop-quality.ts` state-derived quality in `engine/postharvest.ts#processHarvestLot`, keeping `profile.grade` only as a fallback where no quality record exists.
- **Positive regression**: two lots with different persisted quality produce different graded grades and different register prices.
- **Negative regression**: a caller-supplied `grade` argument remains ignored and cannot upgrade a low-quality lot.

## PH-03 — No duplicate-batch guard on a repeat raw-lot pass [Medium]

- **Evidence**: `processValueAddedBatch` rejects a live source lineage with `DUPLICATE_BATCH` (`engine/value-added-processing.ts:595–603`); `processHarvestLot` instead mints a suffixed `<lot>-GRADED-…-<n>` id (`engine/postharvest.ts:475–483`) and has no `sourceLotId` field on `GradedLotState` (lines 121–126).
- **Impact**: a second pass over a still-live raw lot mints a second graded lot and posts a second labour/energy charge. Quantity is still bounded by the consumed raw units, so no mass is double-minted, but the advertised duplicate guard is absent on this path.
- **Exact fix**: add `sourceLotId` to `GradedLotState` and reject a second pass whose earlier graded output still has positive quantity, with code `DUPLICATE_BATCH`; allow reprocessing after the first graded lot is sold.
- **Positive regression**: a second immediate pass returns `DUPLICATE_BATCH` with unchanged cash, inventory and capacity counters.
- **Negative regression**: after the first graded lot is fully sold, reprocessing the raw remainder succeeds with a new unique graded id.

## PH-04 — Prompt's "grade-dependent ¢/kg" price authority is stale [Low]

- **Evidence**: `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (lines 195–203) returns `PROCESSING_LINES[kind].salePriceCentsPerKg`, a **per-line** register; graded crop lots price from `gradedLotPriceCentsPerKg = round(valueCents/quantity)` (lines 314–320) and `settledLotPriceCents` caps cash at the grade-adjusted quote (`engine/market-sale-paths.ts:205–290`). Neither is described by "grade-dependent ¢/kg" for the four postharvest lines.
- **Impact**: an auditor or agent following section 3.5 of the prompt expects a per-grade register that does not exist; implementation is caller-proof regardless.
- **Exact fix**: documentation-only — restate the authority as "line register price for `processed_*`; booked-value/grade-adjusted quote for `-GRADED`" in the prompt/doc; no source change required for price safety.
- **Positive regression**: a caller-supplied `priceCents`/`grade` at `sell_direct`/`sell_product` appears in `ignoredArgs` and cash uses the engine quote.
- **Negative regression**: an expired or withdrawn lot is rejected with `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` despite a caller grade label.

## Non-findings / verified-correct boundaries

- `MAX_POSTHARVEST_LINES = 8` (postharvest.ts:129) is distinct from `MAX_PROCESSING_LINES = 6` (value-added-processing.ts:277); both guards precede ledger writes.
- `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a `processedKg` day-key age window; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` is the dated lot life; `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` keeps the map inside the invariant.
- Both Night spoilage helpers have live callers at `engine/labor-system.ts:691–692`.
- All sale outlets (market-channels.ts, markets.ts, markets-specialty.ts) read `finishedGoodPriceCentsPerKg` / `finishedGoodSaleGate`; caller price keys are echoed as ignored.
