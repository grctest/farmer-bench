# Verification — 47 deadstock-versus-cull farmer

## Fixed evidence setup
- Seed: 42; ruleset: current (`realism_v1` baseline); opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime **not re-probed**.

## Verified (source-verified)
- `deadStockConditionSeverity`, `deadStockDeadlineHours`, `deadStockCompliance` exist and are consumed at three sites: predation gate, observation, Night waste inspection.
- Night inspection charges cash once per due day; disposal compounding charges geometrically and seeds an outbreak (`staleDisposalClock`).
- `manage_predation action=dispose` is the real disposal action, priced and method-validated.
- Deadstock sale is explicitly refused (`DEADSTOCK_NOT_SALEABLE`) in both the sale and cull outlets with no cash posting.
- The disposal observation's enabling tool is `manage_livestock`, which has no dispose action.

## Not verified
- 365-day cash/NAV split between cull revenue and deadstock cost (harness not run).
- Whether an aggregate herd can actually reach a sale with undisposed death movements (F47-4 is source-reasoned, not runtime-probed).

## Queries used
- `deadStockDeadlineHours|deadStockCompliance|deadStock|deadstock`
- `dispose|deadStockDisposalGate|DEADSTOCK` under `src/farmbench/tools`
- `saleGateForHerd`, `arrivalStandstill`

## Evidence-class summary
source-verified: F47-1..F47-4. runtime-probed: none. committed-artifact: none. historical: none.
