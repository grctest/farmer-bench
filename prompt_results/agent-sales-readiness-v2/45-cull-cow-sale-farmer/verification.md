# Verification — 45 cull-cow-sale farmer

## Fixed evidence setup
- Seed: 42
- Ruleset: current (`realism_v1` baseline, `run-config.ts#resolveRunConfig`)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised by the brief).

## What was verified (source-verified)
- `sellLivestock` handler, registration (`MANAGE_LIVESTOCK_ACTIONS` / `LIVESTOCK_ACTION_HANDLERS`), engine pricing, gate, settlement and reputation.
- `defaultCullPriceCentsPerHead`, `cullPriceCurve`, `saleGateForHerd`, `transportWelfare` all exist and have live callers on the cull-sale path.
- Caller price arguments are ignored; caller cull class can only be downgraded.
- Deadstock is rejected explicitly (`DEADSTOCK_NOT_SALEABLE`) before cash.
- The `gateContext` branch of `saleGateForHerd` has no caller.

## What could not be verified
- Actual cash/NAV landing over a 365-day fixed-seed run (harness not run).
- Runtime availability predicate for `manage_livestock action:sell` in `availableToolsForState`.

## Queries used (rg-equivalent)
- `sellLivestock|cullQuoteForHerd|cull_livestock|saleGateForHerd|transportWelfare|defaultCullPriceCentsPerHead|cullPriceCurve`
- `arrivalStandstill`, `gateContext`, `saleGateForHerd`
- `CULL_PRODUCT_BY_SPECIES`, `MANAGE_LIVESTOCK_ACTIONS`

## Evidence-class summary
- source-verified: all findings F45-1..F45-6.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none.

## Enhancement pass

Re-verified every finding against the current tree (no harness, provider or lat CLI run; no dispatcher probe authorised).

- **Re-verified:** `sellLivestock` price-arg ignore path (`registry-livestock.ts:2683-2693, 2965`); `sellLivestockProduct` price rejection (`registry-livestock-sales.ts:435-447`); observation culls slice (`observe-views.ts:1040-1072`) vs settlement (`registry-livestock.ts:2725-2745, 2760-2764, 2862`); `cull_livestock` flat pricing (`animal-care.ts:1078-1096`); `transportWelfare` (`livestock-welfare.ts:331-377`); `saleGateForHerd` dead `gateContext` branch (`livestock-cohorts.ts:1713, 1795-1800`, no caller); duplicated class tables (`registry-livestock.ts:2577-2584` vs `livestock-ration.ts:1457-1464`).
- **Corrected:** F45-4 - the "0.75 payout floor" is the mortality-term floor only; the 25 h poor total multiplier is ~0.585. The welfare function range is 331-377.
- **New:** NEW-01 - `cull_livestock` ignores caller transport args (`animal-care.ts:1051-1056, 1136`), the mirror of F45-1.
- **Could not verify:** 365-day cash/NAV landing and runtime availability (harness not run; runtime not re-probed).
- **Queries used:** `sellLivestock|cullQuoteForHerd|CULL_CLASS_DISCOUNT|liveSaleListedPriceCentsPerHead|ignoredArgs`; `cullPriceCurve|defaultCullPriceCentsPerHead|saleGateForHerd|transportWelfare`; `gateContext`; `cull_livestock|priceCentsPerKg`.
- **Evidence classes:** source-verified: F45-1..F45-6, NEW-01. committed-artifact: none. runtime-probed: none. historical: none.
