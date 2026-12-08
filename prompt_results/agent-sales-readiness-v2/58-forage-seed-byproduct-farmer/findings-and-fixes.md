# Findings and fixes - 58 forage-seed-byproduct farmer

## High

### F58-01 (High -> Medium) - Only the oldest resolved forage test ever applies
- **Severity**: High -> **Medium** (paid action with no effect; the persistent stale-NAV claim is
  not supported).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/forage.ts:822-844`.
- **Why it matters**: `tests.find(test => test.lotId === lot.id && test.rfv !== undefined)`
  returns the first resolved test. After it sets `lot.testedRfv`, a later, higher-quality test is
  ignored (`if (rfv === lot.testedRfv) return lot`). The test fee
  (`FORAGE_TEST_COST_CENTS`, `forage.ts:202`) is still charged, and `tests.filter` at
  `forage.ts:868` only drops unresolved tests, so the stale record keeps winning.
- **Fix**: pick the most recent resolved test (highest `resultDay`), and retire older tests for the
  same lot.
- **Positive regression**: test a lot, advance 3 days, test again with different quality, advance 3
  days -> `testedRfv` equals the second result and `valueCentsPerKg` reflects it.
- **Negative regression**: one test -> one revaluation; selling after it prices from that RFV.
- **Correction**: the cross-night scenario is wrong. Resolved tests are removed at the end of every
  Night pass (`tests.filter((test) => test.rfv === undefined)`, `forage.ts:868`), so a test that
  resolved on an earlier night is gone and cannot keep winning. The real defect is narrower:
  `testForageLot` allows several pending tests for one lot (`forage.ts:1329-1379`), they all
  resolve on the same night, and `find` applies only the first while the rest are dropped
  unapplied - their fees are wasted. Severity drops to Medium because the loss is bounded by the
  test fee and no stale value persists.
- **Improved fix**: keep the latest test per lot (or reject a second pending test for the same lot
  in `testForageLot`), and only drop a resolved test after its result has been applied.

## Medium

### F58-02 - No byproduct sale outlet
- **Severity**: Medium (partial mechanic / persona unsupported).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts:448-463` (livestock category
  only, no byproduct branch); `src/farmbench/engine/diversified-enterprises.ts:318-325` (digestate is
  apply-only).
- **Why it matters**: the persona "tries to sell seed and byproducts" has no callable sale. The only
  byproduct logic is a refusal gate and `apply_digestate`.
- **Fix**: add a documented byproduct outlet routed through `byproductSaleGate`, or surface the
  "applied, not sold" fact in observation so an agent stops trying.
- **Positive regression**: digestate lot -> `apply_digestate` succeeds; a sale attempt returns
  `NOT_SELLABLE` with `enablingTool: apply_digestate`.
- **Negative regression**: milk lot still sells through `sell_product` unchanged.
- **Re-verified**: `sellLivestockProduct` still requires `product.category === 'livestock'` and a
  mapped species (`registry-livestock-sales.ts:448-463`); `apply_digestate` is the only digestate
  consumer (`src/farmbench/tools/registry/diversification.ts:385-387`, `:514`). Confirmed.
- **Fix assessment**: Valid. The gate now also runs on the Night fill path
  (`src/farmbench/engine/market-system.ts:1414`), which strengthens the "applied, not sold" story
  but does not create a sale outlet.

### F58-03 (Medium; scope corrected) - `byproductSaleGate` is not enforced at every outlet
- **Severity**: Medium (compliance gap) - unchanged.
- **Evidence**: source-verified for call sites; the bypass is not demonstrated.
- **Where**: gate defined `src/farmbench/engine/diversified-enterprises.ts:304-327`; called at
  `src/farmbench/tools/registry/market-channels.ts:422` and
  `src/farmbench/tools/registry/markets-specialty.ts:912`; not imported by
  `markets-tool-sell-spot.ts`, `logistics.ts` or `markets.ts` (`sell_forage`).
- **Why it matters**: the rubric requires every sale outlet to enforce the same gate. If a seed or
  digestate lot ever reaches spot/haul/forage settlement, nothing there refuses it.
- **Fix**: apply `byproductSaleGate` centrally, e.g. inside `settledLotPriceCents` or `sellSpotLot`.
- **Positive regression**: place a seed lot in inventory, attempt `sell_spot` -> `NOT_SELLABLE`.
- **Negative regression**: a normal corn lot still sells at spot.
- **Correction**: the gate also runs on the Night fill path
  (`src/farmbench/engine/market-system.ts:1414-1424`), so the guarded set is three outlets, not two.
  It is still absent from `sell_spot` (`markets-tool-sell-spot.ts`), `logistics.ts` and
  `sell_forage`; note `sell_forage` only admits hay/silage (`markets.ts:639-646`), so seed and
  digestate cannot reach it. The remaining unproven risk is a seed/digestate lot reaching
  `sell_spot` or hauling.
- **Fix assessment**: Valid; prefer the central `sellSpotLot` guard so every outlet inherits it.

## Low

### F58-04 - Hay prices from the catalog base, not the live market
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/markets.ts:727-729` (`catalogPrice` from
  `context.catalog`), while other outlets read `marketPrice(market, crop)`.
- **Why it matters**: hay cannot respond to market moves, so the "priced by tested RFV" lens is
  really "priced by RFV times a fixed catalog number".
- **Fix**: use the market hay quote as the base before the RFV and spoilage factors.
- **Re-verified**: the quote still starts from `context.catalog.products...base_price.amount_cents`
  (`markets.ts:727-732`). Hay is a real market commodity with a seasonal profile and kg unit
  (`src/farmbench/engine/markets.ts:353-358`), so the live `marketPrice` exists and is being
  bypassed. Confirmed.
- **Fix assessment**: Valid.

### F58-05 - Storage capacities are uncalibrated placeholders
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/forage-constants.ts:14-29`.
- **Why it matters**: the code comment itself marks them `estimate`/`low` pending calibration.
- **Fix**: calibrate and record the basis.
- **Re-verified**: `FORAGE_STORAGE_CAPACITY_KG` is still 60k/25k/35k/80k with the "uncalibrated
  estimate/low pending M2-14" comment (`forage-constants.ts:14-29`). Confirmed.

## New findings (enhancement pass)

### NEW-01 - RFV revaluation compounds on the already-revalued lot value
- **Severity**: Medium (hidden state / value drift).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/forage.ts:828-844` (the factor multiplies the current
  `lot.valueCentsPerKg`), `:833-842` (the inventory lot is overwritten with the product).
- **Why it matters**: each applied test multiplies the previous revalued price by
  `clamp(rfv/100, 0.6, 1.2)` instead of rebasing to the lot's original value. Two tests at RFV 80
  leave 0.64x; repeated mediocre tests walk the value down to the 6-cent floor, and a high test
  after a low one cannot recover the original value. The inventory `valueCents` and the `forage`
  lot therefore drift with the number of tests, not just with the latest RFV.
- **Fix**: persist the untested base value (or the last RFV factor) on the forage lot and compute
  `valueCentsPerKg = base * clamp(rfv/100, 0.6, 1.2)` from it; retire the applied test record.
- **Positive regression**: test a lot at RFV 80, then at RFV 100 -> the second value equals the
  original untested value, not 1.2x the first.
- **Negative regression**: one test at RFV 80 still prices the sale at 0.8x, and selling the whole
  lot removes the revalued inventory exactly once.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F58-01 | Corrected (High -> Medium; cross-night claim wrong, same-night duplicates are the real defect) |
| F58-02 | Confirmed |
| F58-03 | Corrected (scope: Night fill path also guarded) |
| F58-04 | Confirmed |
| F58-05 | Confirmed |
| NEW-01 | New |

Counts: 3 confirmed / 2 corrected / 0 invalidated / 1 new.
