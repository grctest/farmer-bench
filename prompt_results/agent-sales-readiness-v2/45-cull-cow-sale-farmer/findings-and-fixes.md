# Findings and fixes — 45 cull-cow-sale farmer

Severity counts: Critical 0 · High 0 · Medium 4 · Low 2.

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

## F45-2 — Observation cull quote differs from settlement and hides prime herds

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` culls slice (1040-1072) vs `registry-livestock.ts#sellLivestock` (2740-2745, 2862-2867)
- **Why it matters:** the observation filters `cullClass !== 'prime'`, so a saleable prime animal is never surfaced, and `readQuoteCentsPerHead` omits the catalog floor, procedure multiplier, welfare multiplier and commission that settlement applies. The displayed number is systematically different from the paid number.
- **Fix:** include all herds that `sellLivestock` would accept (or add a distinct `saleable` slice) and compute the displayed number from `cullQuoteForHerd`, exposing commission and welfare as separate fields.
- **Regression scenarios:**
  - Positive: a prime beef herd appears in the sale slice with a quote equal to `cullQuoteForHerd(...).priceCentsPerHead`.
  - Negative: an empty-livestock state produces no cull slice.

## F45-3 — Two live-head outlets price the same animal differently

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (1078-1096) vs `registry-livestock.ts#sellLivestock` (2725-2745)
- **Why it matters:** `cull_livestock` prices with `defaultCullPriceCentsPerHead` only, while `manage_livestock action:sell` applies `cullPriceCurve`, the catalog floor, procedure and welfare multipliers. For an open cow the two outlets offer materially different money for the same head, so the agent can arbitrage the higher outlet. `livestock.md:85` documents them as separate outlets but not the price divergence.
- **Fix:** route `cull_livestock` through the same `cullQuoteForHerd`/curve authority, or explicitly cap the economic cull at the curve value.
- **Regression scenarios:**
  - Positive: an `open_cow` sold through either outlet yields the same per-head price.
  - Negative: a `prime` cow keeps the unchanged full price in both outlets.

## F45-4 — Transport welfare has no hard limit

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/livestock-welfare.ts#transportWelfare` (341-374); `registry-livestock.ts:2848-2873`
- **Why it matters:** a 25-hour "poor" journey is labelled `journey exceeds welfare limit` yet still settles, at the 0.75 payout floor plus a recorded violation. An agent can legally realize a cull sale that the model itself flags as a welfare breach, which is both a compliance gap and an economic inconsistency.
- **Fix:** return a refusal code (e.g. `TRANSPORT_WELFARE_EXCEEDED`) when hours exceed a published maximum or `transportScore < 30`, unless an explicit risk-acceptance argument is supplied.
- **Regression scenarios:**
  - Positive: `transport: 'poor', hours: 30` → refused, no cash, no head removed.
  - Negative: `transport: 'standard', hours: 4` → `OK` at the standard multiplier.

## F45-5 — Dead `gateContext` standstill branch in `saleGateForHerd`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1713, 1794-1811)
- **Why it matters:** no caller supplies `gateContext`, so the movements/clockOrdinal standstill branch is unreachable; standstill is enforced elsewhere (`livestock-sale-gate.ts:450`). Two standstill authorities invite drift.
- **Fix:** remove the parameter and branch, or pass `gateContext` from the wrapper and delete the duplicate check.
- **Regression scenarios:**
  - Positive: a herd within an arrival standstill is still refused after removing the dead branch.
  - Negative: a clean herd is still allowed.

## F45-6 — Duplicated cull-class factor tables

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `registry-livestock.ts#CULL_CLASS_DISCOUNT` (2577-2584) vs `livestock-ration.ts#cullPriceCurve` (1457-1464)
- **Why it matters:** the downgrade-only caller-class check uses a copy of the curve's factors. If one changes, a caller class could be rejected or accepted against a stale ranking.
- **Fix:** export the curve table and import it in the handler.
- **Regression scenarios:**
  - Positive: changing the curve factor changes the downgrade decision identically.
  - Negative: a prime herd with no caller class is unaffected.
