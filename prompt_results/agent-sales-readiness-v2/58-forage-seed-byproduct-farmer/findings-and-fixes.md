# Findings and fixes - 58 forage-seed-byproduct farmer

## High

### F58-01 - Only the oldest resolved forage test ever applies
- **Severity**: High (paid action with no effect; NAV can stay stale).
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

### F58-03 - `byproductSaleGate` is not enforced at every outlet
- **Severity**: Medium (compliance gap).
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

## Low

### F58-04 - Hay prices from the catalog base, not the live market
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/markets.ts:727-729` (`catalogPrice` from
  `context.catalog`), while other outlets read `marketPrice(market, crop)`.
- **Why it matters**: hay cannot respond to market moves, so the "priced by tested RFV" lens is
  really "priced by RFV times a fixed catalog number".
- **Fix**: use the market hay quote as the base before the RFV and spoilage factors.

### F58-05 - Storage capacities are uncalibrated placeholders
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/forage-constants.ts:14-29`.
- **Why it matters**: the code comment itself marks them `estimate`/`low` pending calibration.
- **Fix**: calibrate and record the basis.
