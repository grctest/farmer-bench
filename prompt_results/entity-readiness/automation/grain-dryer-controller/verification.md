# Verification - grain dryer controller (`grain_dryer_controller`)

## Scope and method

Source-first audit of the current tree. No app run, dispatcher probe, provider, test suite or check chain. Fixed setup if a probe were authorised: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

Evidence classes: **source-verified** (all findings), **committed-artifact** (not used for current status), **runtime-probed** (none), **historical** (none).

## Files read

Engine: `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `automation-profiles.ts`, `power-system.ts`, `drying.ts`, `fuel-pricing.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `clock.ts`, `ledger.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `direct-channels.ts`.

Tools/runner: `tools/registry/operations.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`.

Docs: `lat.md/scheduler.md`, `scoring.md`, `land-water.md`, `providers.md` plus `lat search`/`lat locate`; `README.md`/`CHANGELOG.md` as shared batch context.

## Key checks

- Profile numbers vs the prompt (exact match).
- Purchase gates and single posting; failure leaves state untouched.
- Drying through `planDryerBatch`/`dryerBatchFuelGallons`/`settleNightDriedLot`; per-lot vs aggregate capacity (GD-M1).
- Idempotency once key, tank burn-down, cash posting.
- Wear/service/alert constants; 8 kW load; `report_grid_outage` schema.
- Live callers of the observation helpers (test-only suspicion refuted).
- NAV/forced liquidation/resale; invariants and year-boundary persistence.

## Committed artifacts

`docs/reference/tools/*.json` (2026-11-27) predate the registry sources (2026-12-10/11) and were not used for current schemas.

## Not verified

- Runtime execution, 365-day profitability, second season.
- Live dispatcher purchase/drying path (not authorised); GD-M1 is a source-derived arithmetic defect.

## Environment

No I/O errors occurred in this audit.
