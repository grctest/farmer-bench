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
