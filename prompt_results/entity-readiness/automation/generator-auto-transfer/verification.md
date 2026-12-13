# Verification - generator auto-transfer (`generator_auto_transfer`)

## Scope and method

Source-first audit of the current tree. No app run, dispatcher probe, provider, test suite or check chain. Fixed setup if a probe were authorised: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

Evidence classes: **source-verified** (all findings), **committed-artifact** (not used for current status), **runtime-probed** (none), **historical** (none).

## Files read

Engine: `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `automation-profiles.ts`, `power-engine.ts`/`power-system.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `clock.ts`, `ledger.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `direct-channels.ts`, `infrastructure-assets.ts`.

Tools/runner: `tools/registry/operations.ts`, `tools/registry/infrastructure.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`.

Docs: `lat.md/scheduler.md`, `scoring.md`, `land-water.md`, `environmental-systems.md`, `providers.md` plus `lat search`/`lat locate`; `README.md`/`CHANGELOG.md` as shared batch context.

## Key checks

- Profile numbers vs the prompt (exact match), including 0 kW/0 h saved and minScale 0.
- Purchase: single posting plus `installGenerator(20,200)`; no install on failure; duplicate refused.
- Distinction from the infrastructure `generator` asset (`generatorInfrastructureFactor`).
- `generatorUsable`/`powerAvailable`, 0.05 L/kW-night burn, 2-night reserve alert, exhaustion notice.
- Notice-only Night effect honestly labelled; wear only on carried outage nights.
- `security` rule sharing with the camera and hidden `assetId`.
- `report_grid_outage` schema.
- Live callers of the observation helpers (test-only suspicion refuted).
- NAV/resale (power fields cleared on sale) and year-boundary persistence.

## Committed artifacts

`docs/reference/tools/*.json` (2026-11-27) predate the registry sources (2026-12-10/11) and were not used for current schemas.

## Not verified

- Runtime execution, 365-day profitability, second season.
- Live dispatcher purchase/outage path (not authorised).

## Environment

No I/O errors occurred in this audit.
