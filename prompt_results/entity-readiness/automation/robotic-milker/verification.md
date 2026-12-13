# Verification - robotic milker (`robotic_milker`)

## Scope and method

Source-first audit of the current tree. No app run, dispatcher probe, model provider, test suite or check chain. Fixed setup if a probe were later authorised: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

Evidence classes: **source-verified** (used for every finding), **committed-artifact** (not used for current status), **runtime-probed** (none), **historical** (none).

## Files read

Engine: `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `automation-profiles.ts`, `power-system.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `clock.ts`, `ledger.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `dairy-operations.ts`, `machinery.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/herd-state.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `direct-channels.ts`.

Tools/runner: `tools/registry/operations.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-husbandry.ts`.

Docs: `lat.md/scheduler.md`, `scoring.md`, `land-water.md`, `providers.md` plus `lat search`/`lat locate`; `README.md`/`CHANGELOG.md` as shared batch context.

## Key checks

- Profile numbers vs the prompt (exact match).
- Purchase gates, id minting, single posting, no posting on failure.
- `set_milking` membership in `AUTOMATION_RULE_KINDS` (the prompt's stage-3 claim is stale; RM-01 is resolved).
- Night advisory/power/execute path and wear-once.
- Stamp -> `missedMilkingFactor`/mastitis downstream reads; collect gate.
- Power load 6 kW and `report_grid_outage` schema.
- Live callers of the observation helpers (test-only suspicion refuted).
- NAV/forced liquidation/resale; invariants and year-boundary persistence.

## Committed artifacts

`docs/reference/tools/*.json` are dated 2026-11-27 while registry sources changed 2026-12-10/11; they were not used to establish current schemas.

## Not verified

- Runtime execution, 365-day profitability, second season.
- Live dispatcher purchase/milking path (not authorised).

## Environment

No I/O errors occurred in this audit.
