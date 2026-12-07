# Wind turbine site — verification

## Method

Source-first. Traced the wind path from the public tools through registry, validation, handler, engine, weather, ledger/meter, NAV and invariants. Every prompt-cited symbol was located in the current tree. `lat.md/` used as intent; source as truth. No execution.

## Sources read

- `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`
- `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `dry-run.ts`, `tool-codes.ts`, `input-schema-fallbacks.json`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `state/invariants-extra.ts`
- `src/farmbench/engine/weather.ts`, `calibrated-weather.ts`, `finance/structure-wear-night.ts`, `events.ts`
- `src/farmbench/engine/profit-opportunities.ts`, `engine/lender.ts`
- `lat.md/enterprise-economics.md`, `land-water.md`, `weather.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`
- Committed tests (artifacts): `tests/energy-settlement.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/energy-fixes-weather.test.ts`.

## Evidence classes used

**source-verified** (all findings), **committed-artifact** (test contents), **historical** (WI-01/WI-02/WI-R3 prompt notes). No **runtime-probed** claim.

## Prior-audit items checked

| Item | Prompt status | Current-source status |
|---|---|---|
| WI-01 retire releases payable, clears energyUse, removes records | Resolved | Confirmed in `diversification.ts` 699-771; no resale proceeds (EN-WIN-09). |
| WI-R3 wind multiplier persisted and invariant-bounded | Source-verified | Confirmed: persisted at 894, bounded at `invariants-extra.ts` 284-287. |
| WI-02 regime multipliers indirect, multiplier absent from status | Remains Medium | Confirmed (EN-WIN-04): regime multiplier not disclosed; resource multiplier shown post-settlement. |

## Claims not verified

- Any seeded 365-day kWh, revenue or NAV figure (not run).
- Pass/fail of committed tests (not run).
- Regime-ordering behaviour at runtime (test artifact only).

## Runtime probes not performed

None. No `bun test`, no full check chain, no live provider, no dispatcher probe. Runtime behaviour is **not re-probed**.

## Prompt-drift notes

- `ENERGY_CONTRACTED_FLOOR_SHARE` is exported, not private.
- The power-continuity NAV bucket has an opt-in producer in current source (`derivePowerAvailabilityFactor` via `applyPowerAvailabilityBucket`); with the flag off it stays neutral. Not credited in any figure here.
