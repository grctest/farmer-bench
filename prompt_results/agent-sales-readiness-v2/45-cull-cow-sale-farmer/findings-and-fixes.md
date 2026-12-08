# Findings and fixes — 45 cull-cow-sale farmer

Severity counts: Critical 0 · High 0 · Medium 4 -> 5 · Low 2 (enhancement pass adds NEW-01).

---

## F45-1 — Caller price arguments are silently ignored, not rejected

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (2683-2693, 2965); contrast `registry-livestock-sales.ts#sellLivestockProduct` (435-447)
- **Why it matters:** `manage_livestock action:sell` accepts `priceCentsPerHead`/`priceCentsPerKg`, echoes them in `ignoredArgs`, and settles the engine price. The product outlet rejects the same arguments with `INVALID_SALE`. An agent cannot tell from the response contract which outlet will refuse and which will quietly override it; a mistaken belief that a price was used can distort planning.
- **Fix:** introduce a shared `LIVE_HEAD_PRICE_ARGS` set and return `VALIDATION_ERROR` (with `ignoredArgs` removed) when any is supplied, matching the product path; or delete them from the generated schema.
- **Regression scenarios:**
  - Positive: `sell` with `priceCentsPerHead: 9_999_999` → rejected, cash and herd unchanged.
  - Negative: `sell` with no price args → `OK`, `priceSource: 'cull-value-default'`, cash increases by the engine amount.
- Re-verified: `registry-livestock.ts:2683-2693` (price args parsed only to build `ignoredPriceArgs`), `:2965` (echoed in `ignoredArgs`); `registry-livestock-sales.ts:435-447` (`PRODUCT_PRICE_ARGS` → `INVALID_SALE`) (source-verified).
- Fix assessment: Valid as written.

## F45-2 — Observation cull quote differs from settlement and hides prime herds

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` culls slice (1040-1072) vs `registry-livestock.ts#sellLivestock` (2740-2745, 2862-2867)
- **Why it matters:** the observation filters `cullClass !== 'prime'`, so a saleable prime animal is never surfaced, and `readQuoteCentsPerHead` omits the catalog floor, procedure multiplier, welfare multiplier and commission that settlement applies. The displayed number is systematically different from the paid number.
- **Fix:** include all herds that `sellLivestock` would accept (or add a distinct `saleable` slice) and compute the displayed number from `cullQuoteForHerd`, exposing commission and welfare as separate fields.
- **Regression scenarios:**
  - Positive: a prime beef herd appears in the sale slice with a quote equal to `cullQuoteForHerd(...).priceCentsPerHead`.
  - Negative: an empty-livestock state produces no cull slice.
- Re-verified: `observe-views.ts:1040-1072` filters `cullClass !== 'prime'` and computes `readQuoteCentsPerHead` from `cullPriceCurve` only (no `cullQuoteForHerd`, procedure, catalog floor, welfare or commission); settlement applies all of those at `registry-livestock.ts:2725-2745` and `:2760-2764, 2862` (source-verified).
- Fix assessment: Valid as written.

## F45-3 — Two live-head outlets price the same animal differently

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (1078-1096) vs `registry-livestock.ts#sellLivestock` (2725-2745)
- **Why it matters:** `cull_livestock` prices with `defaultCullPriceCentsPerHead` only, while `manage_livestock action:sell` applies `cullPriceCurve`, the catalog floor, procedure and welfare multipliers. For an open cow the two outlets offer materially different money for the same head, so the agent can arbitrage the higher outlet. `livestock.md:85` documents them as separate outlets but not the price divergence.
- **Fix:** route `cull_livestock` through the same `cullQuoteForHerd`/curve authority, or explicitly cap the economic cull at the curve value.
- **Regression scenarios:**
  - Positive: an `open_cow` sold through either outlet yields the same per-head price.
  - Negative: a `prime` cow keeps the unchanged full price in both outlets.
- Re-verified: `animal-care.ts:1078-1096` prices with `defaultCullPriceCentsPerHead` only (no curve/catalog floor/procedure), while `registry-livestock.ts:2725-2745` applies the curve, floor, procedure and welfare multipliers (source-verified).
- Fix assessment: Valid as written, but it regresses nothing only if the shared authority keeps the spent-hen catalog floor and the `prime` special case; a per-outlet cap alone would leave the arbitrage when the curve is above the flat value.

## F45-4 — Transport welfare has no hard limit

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/livestock-welfare.ts#transportWelfare` (331-377, corrected from 341-374); `registry-livestock.ts:2848-2873`
- **Why it matters:** a 25-hour "poor" journey is labelled `journey exceeds welfare limit` (an `issues` string only, `livestock-welfare.ts:346`) yet still settles, at a deeply discounted payout plus a recorded violation. Corrected number: for 25 h poor, `transportScore` is 0, shrink 18.8% and mortality 2%, so `payoutMultiplier` is ~0.585; the 0.75 floor applies only to the mortality term (`max(0.75, 1 - mortality*10)`, line 367), not to the total. An agent can legally realize a cull sale that the model itself flags as a welfare breach, which is both a compliance gap and an economic inconsistency.
- **Fix:** return a refusal code (e.g. `TRANSPORT_WELFARE_EXCEEDED`) when hours exceed a published maximum or `transportScore < 30`, unless an explicit risk-acceptance argument is supplied.
- **Regression scenarios:**
  - Positive: `transport: 'poor', hours: 30` → refused, no cash, no head removed.
  - Negative: `transport: 'standard', hours: 4` → `OK` at the standard multiplier.
- Re-verified: `livestock-welfare.ts:331-377` (severity of `violation` at line 374, issues at 343-347); `registry-livestock.ts:2848-2873` (transport result is priced and the violation recorded) (source-verified).
- Fix assessment: Valid as written, but the refusal would also apply to the other transport consumers (`process_livestock`, `cull_livestock` fixed standard/4 h); scope it to a published maximum hours rather than `transportScore < 30` alone so a long standard journey is not silently refused elsewhere.

## F45-5 — Dead `gateContext` standstill branch in `saleGateForHerd`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1713, 1794-1811)
- **Why it matters:** no caller supplies `gateContext`, so the movements/clockOrdinal standstill branch is unreachable; standstill is enforced elsewhere (`livestock-sale-gate.ts:450`). Two standstill authorities invite drift.
- **Fix:** remove the parameter and branch, or pass `gateContext` from the wrapper and delete the duplicate check.
- **Regression scenarios:**
  - Positive: a herd within an arrival standstill is still refused after removing the dead branch.
  - Negative: a clean herd is still allowed.
- Re-verified: `gateContext` is declared only at `livestock-cohorts.ts:1713` and read only at `:1795-1800`; no caller passes it (`livestock-sale-gate.ts:582` passes four args) and arrival standstill is enforced at `livestock-sale-gate.ts:450` (source-verified).
- Fix assessment: Valid as written (remove the parameter and branch).

## F45-6 — Duplicated cull-class factor tables

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `registry-livestock.ts#CULL_CLASS_DISCOUNT` (2577-2584) vs `livestock-ration.ts#cullPriceCurve` (1457-1464)
- **Why it matters:** the downgrade-only caller-class check uses a copy of the curve's factors. If one changes, a caller class could be rejected or accepted against a stale ranking.
- **Fix:** export the curve table and import it in the handler.
- **Regression scenarios:**
  - Positive: changing the curve factor changes the downgrade decision identically.
  - Negative: a prime herd with no caller class is unaffected.
- Re-verified: `CULL_CLASS_DISCOUNT` (`registry-livestock.ts:2577-2584`) is value-identical to `baseCurve` inside `cullPriceCurve` (`livestock-ration.ts:1457-1464`) (source-verified).
- Fix assessment: Valid as written.

## New findings (enhancement pass)

## NEW-01 - `cull_livestock` silently ignores caller transport arguments

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/animal-care.ts` `cull_livestock` (1051-1062, echo at 1136, returned transport fields 1151-1157)
- **Why it matters:** the economic-cull outlet always settles `transportWelfare({condition: 'standard', hours: 4, ...})`; caller `transport`, `transportCondition`, `transportHours` and `hours` are collected only into `ignoredArgs` (1051-1056, 1136). An agent that requests a careful or poor journey still gets the standard/4 h payout multiplier and welfare fields, and `lat.md/livestock.md:85` describes the outlet as settling "with its transport adjustment" even though the adjustment is not caller-controlled. This is the mirror of F45-1 on the other live-head outlet: one outlet honours transport args and one silently drops them.
- **Fix:** either honour the transport arguments in `cull_livestock` through the same `transportWelfare` call as `sellLivestock`, or reject them explicitly (remove them from the schema/return `VALIDATION_ERROR`) and correct the `livestock.md` wording.
- **Regression scenarios:**
  - Positive: `cull_livestock` with `transport: 'poor', hours: 25` produces the same multiplier/violation as `manage_livestock action:sell` for the same herd, or is rejected with a named code.
  - Negative: `cull_livestock` with no transport args keeps the current standard/4 h payout and no welfare violation.

## Enhancement pass summary

- F45-1: Confirmed (source-verified).
- F45-2: Confirmed (source-verified).
- F45-3: Confirmed (source-verified).
- F45-4: Corrected - mechanism holds, but the "0.75 payout floor" number was wrong (that floor applies only to the mortality factor; total multiplier is ~0.585 for 25 h poor) and the welfare line range was 331-377, not 341-374.
- F45-5: Confirmed (source-verified).
- F45-6: Confirmed (source-verified).
- NEW-01: New Medium finding - `cull_livestock` ignores caller transport args.
- Counts: confirmed 5, corrected 1, invalidated 0, new 1.
- Runtime: not re-probed (no dispatcher probe authorised).
