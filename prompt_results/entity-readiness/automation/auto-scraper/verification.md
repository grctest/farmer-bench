# Verification - auto scraper (`auto_scraper`)

## Scope and method

Source-first audit of the current tree. No app run, dispatcher probe, provider, test suite or check chain. Fixed setup if a probe were authorised: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

Evidence classes: **source-verified** (all findings), **committed-artifact** (not used for current status), **runtime-probed** (none), **historical** (none).

## Files read

Engine: `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `automation-profiles.ts`, `power-system.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `clock.ts`, `ledger.ts`, `manure-storage.ts`, `finance-system.ts`, `livestock.ts`, `livestock-tick.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/herd-state.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `state/manure-invariants.ts`, `direct-channels.ts`, `machinery.ts`, `dairy-operations.ts`.

Tools/runner: `tools/registry/operations.ts`, `tools/registry/manure.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/livestock/registry-livestock.ts`.

Docs: `lat.md/scheduler.md`, `scoring.md`, `land-water.md`, `providers.md` plus `lat search`/`lat locate`; `README.md`/`CHANGELOG.md` as shared batch context.

## Key checks

- Profile numbers vs the prompt (exact match).
- Purchase gates, id minting, single posting, no posting on failure.
- Rule binding for the shared `overnight_work_continuation` kind.
- Night advisory/power/execute and wear-once.
- `autoScraping` mutation vs the manure pool authorities (`herdManureKg`, `manureReconciliation`, storage Night, field application, paid removal).
- 2 kW load and `report_grid_outage` schema.
- Live callers of the observation helpers (test-only suspicion refuted).
- NAV/forced liquidation/resale; invariants and year-boundary persistence.

## Committed artifacts

`docs/reference/tools/*.json` (2026-11-27) are older than the registry sources (2026-12-10/11) and were not used to establish current schemas.

## Not verified

- Runtime execution, 365-day profitability, second season.
- Live dispatcher scraper path (not authorised).

## Environment

No I/O errors occurred in this audit.
