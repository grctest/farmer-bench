# Verification -- variety-selection farmer

## What was verified

- `get_variety_ranking` and `get_market_offers` are single registry entries in
  `observe.ts` (`:1587`, `:1717`); ranking reads field soil class and market offers is a
  separate read.
- `rankVarieties` (`varieties.ts:198`) and `rankVarietiesCanonical` (`:279`) compute the
  maturity/frost tradeoff; catalog ranking lives in `catalog/varieties.ts:230`.
- Seed order path: deposit (`input-market.ts:314`), stock caps (`:274`), strike (`:706`),
  price shock (`:779`), scheduled delivery and prepaid ledger post (`:906`, `:920`).
- Order-side refuge is caller-attested (`:933`); planting-side refuge enforces strict
  (`registry-work-order-planting.ts:1519`-`:1561`).
- `plant_field` auto-binds when machine/operator are omitted
  (`registry-work-orders.ts:2514` -> `bindRunnableCropWorkOrder`), and seed is debited only on
  a bound order (`registry-work-order-planting.ts:1569`).
- Soil/yield factors have live callers (`soil-grading.ts:97`, `:221`, `:508`, `:552`).

## What was not verified

- No runtime dispatch, no 365-day season, no economic result. Runtime: **not re-probed**.
- Cancellation/refund of a seed order was not traced end-to-end.
- Market settlement of graded grain was not reconciled against NAV in a run.

## rg / grep queries used

- `get_variety_ranking|get_market_offers`
- `seedOrderDepositCents|seedOrderRefugeCheck|SUPPLIER_PRICE_SHOCK_PROBABILITY|SUPPLIER_STRIKE_PROBABILITY|INPUT_STOCK_CAPS`
- `seedRateSeedsPerAcre|targetPopulationPerAcre|plantingSeedbedFactor|downForceEstablishmentFactor`
- `varietyOrderAvailability|varietySeedCostCentsPerAcre|seedProductIdForVariety|varietyIdFromSeedProductId|seedLotPlantingEligibility`
- `REFUGE_REQUIRED_PCT|cleanoutHoursRequired|stewardshipAudit|seedSkuGateMet|refugeComplianceMet`
- `leadDays|discountPct`

## Evidence summary

All material claims are **source-verified** (file:line). No claim is runtime-probed or
committed-artifact. The economic verdict is **not established**.

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed):

- **VS-01 (Confirmed, Medium)** - `rankVarieties` still takes no field/destination parameter (`varieties.ts:198-238`), `get_variety_ranking` only post-scales by soil class (`observe.ts:1645-1651`), and no persisted variety-plan writer exists.
- **VS-02 (Corrected, Medium)** - the second check at `input-market.ts:933` is still non-strict, but `refugeOrderGate` already blocks at `inputs.ts:327-344` and `input-market.ts:634-652`. The residual hole is the variety-encoded SKU (`<base>::<variety>`), which `isApprovedSeedSku` does not normalize (`specialty-contracts.ts:597-612`) so `refugeRequirementForSeedProduct` skips it; planting uses the base id and still blocks (`registry-work-order-planting.ts:418,1519-1561`).
- **VS-03 (Confirmed, Low)** - duplicate `order: 71` remains at `observe.ts:1698` and `:1715`.
- **VS-04 (Confirmed, Low)** - auto-bind at `registry-work-orders.ts:2505-2515`; one-of machine/operator refused at `:2516-2539`.
- **VS-05 (Confirmed, Low)** - `leadDays` computed at `catalog/varieties.ts:210` but unconsumed; delivery comes from `supplier.delivery` (`input-market.ts:654-659`).

What could not be re-verified: runtime dispatch, a 365-day season, cancellation/refund end-to-end, and market settlement against NAV.

Additional queries used in this pass: `refugeOrderGate\(state`; `seedProductId` in `registry-work-order-planting.ts`; `varietyPlan|record_variety_choice`; `leadDays`; `varietyOrderAvailability`; `isApprovedSeedSku|approvedSkuIds`.

Evidence-class summary: every enhancement claim is **source-verified** (file:line); none is committed-artifact, runtime-probed or historical. Runtime remains "not re-probed".
