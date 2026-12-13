# Verification - egg collector (`egg_collector`)

## Scope and method

Source-first audit of the current tree. No app run, dispatcher probe, provider, test suite or check chain. Fixed setup if a probe were authorised: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

Evidence classes: **source-verified** (all findings), **committed-artifact** (not used for current status), **runtime-probed** (none), **historical** (none).

## Files read

Engine: `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `automation-profiles.ts`, `power-system.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `clock.ts`, `ledger.ts`, `food-safety.ts`, `poultry.ts`, `species-husbandry.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `state/invariants-sensing-marketing-water.ts`, `direct-channels.ts`.

Tools/runner: `tools/registry/operations.ts`, `tools/registry/species-husbandry.ts`, `tools/registry/markets-specialty.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/livestock/registry-livestock.ts`.

Docs: `lat.md/scheduler.md`, `scoring.md`, `land-water.md`, `providers.md` plus `lat search`/`lat locate`; `README.md`/`CHANGELOG.md` as shared batch context.

## Key checks

- Profile numbers vs the prompt (exact match); 200-head layer scale.
- Purchase gates and single posting; failure leaves state untouched.
- Collection bounded by accrued production, catalog-derived value, day-scoped lot id.
- Contaminated lot vs `eggLotContaminationShare` and `dispose_contaminated_eggs` (EG-M1).
- Wear/service/alert constants; 2 kW load; `report_grid_outage` schema.
- Live callers of the observation helpers (test-only suspicion refuted).
- NAV/forced liquidation/resale; invariants and year-boundary persistence.

## Committed artifacts

`docs/reference/tools/*.json` (2026-11-27) predate the registry sources (2026-12-10/11) and were not used for current schemas.

## Not verified

- Runtime execution, 365-day profitability, second season.
- Live dispatcher purchase/collection path (not authorised).

## Environment

No I/O errors occurred in this audit.
