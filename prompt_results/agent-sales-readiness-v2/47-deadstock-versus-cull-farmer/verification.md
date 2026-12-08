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

## Enhancement pass

Re-verified every finding against the current tree (no harness, provider or lat CLI run; no dispatcher probe authorised).

- **Re-verified:** `observe-views.ts:1075-1106` (disposal slice, `enablingTool` at 1101); `tools/registry/predation.ts:98-121` (dispose); `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361-3392`); `deadStockConditionSeverity`/`deadStockDeadlineHours`/`deadStockCompliance` (`waste-system.ts:318-357`, constants 24-72 at 73-75); Night inspection (`:641`); `engine/predation.ts#deadStockDisposalGate` (613-651); sale-gate dead check (`livestock-sale-gate.ts:602-619`); `pairedDisposalClear` (`care.ts:725-744`).
- **Corrected:** none of the finding verdicts; F47-2's gate path clarified to `engine/predation.ts`.
- **New:** NEW-01 - the observation's `disposed` flag uses the latest death, not per-death pairing (`observe-views.ts:1080-1086`).
- **Could not verify:** whether an aggregate herd can actually reach a sale with undisposed death movements (F47-4), and 365-day cash/NAV (harness not run; runtime not re-probed).
- **Queries used:** `deadStockDisposalGate|deadStockCompliance|deadStockDeadlineHours|deadStockConditionSeverity|pairedDisposalClear|staleDisposalClock`; `dispose|DEADSTOCK`; `MANAGE_LIVESTOCK_ACTIONS`; `gateContext`.
- **Evidence classes:** source-verified: F47-1..F47-3, NEW-01; F47-4 source-reasoned. committed-artifact: none. runtime-probed: none. historical: none.
