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
