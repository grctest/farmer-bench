# Verification - auto feeder (`auto_feeder`)

## Scope and method

Source-first audit of the current tree under `/workspace/farmer-bench`. No app run, no dispatcher probe, no model provider, no full test suite. Fixed setup if a probe were later authorised: seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

Evidence classes used: **source-verified** (read from current source), **committed-artifact** (dated generated docs - only used where marked), **runtime-probed** (none), **historical** (none used to establish current status).

## Files read

Engine: `src/farmbench/engine/automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `automation-profiles.ts`, `power-system.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `clock.ts`, `ledger.ts`, `care.ts`, `livestock.ts`, `livestock-tick.ts`, `livestock-depth.ts`, `livestock-sale-gate.ts`, `livestock-movements.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `direct-channels.ts`.

Tools/runner: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/tools/registry/schema-extras.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`.

Docs: `lat.md/scheduler.md`, `scoring.md`, `land-water.md`, `providers.md`, plus `lat search`/`lat locate` lookups; `README.md` and `CHANGELOG.md` are shared context for the batch.

Tests were read only for context (e.g. `tests/unit/automation-fixes-rules.test.ts`); none were run.

## Key checks performed

- Profile table vs the prompt's numbers (exact match).
- Purchase gates and single ledger posting by reading every early return.
- Night path: advisory, power gate, rule-bound execution, second asset pass, wear-once.
- Effect: inventory/value conservation against the NAV sum of lots + herd reserve.
- Power: profile kW -> load -> `powerAvailable` -> Night gate; outage tool schema.
- Observation: live callers of every named helper (test-only suspicion refuted).
- NAV: automation bucket, forced liquidation, resale, no double count with structures/power.
- Invariants: every-tick assertion, asset cap/condition, cash-ledger equality.

## Committed artifacts

`docs/reference/tools/*.json` were generated on 2026-11-27, while the registry sources changed on 2026-12-10/11. They were inspected but **not** used as current evidence; schema claims come from the current source (`registry.ts`).

## Not verified

- Runtime execution of any path, and any 365-day profitability.
- Second-season persistence (expected from source, not observed).
- Exact purchase path end to end through a live dispatcher (not authorised).

## Environment

No I/O errors were encountered during this audit; all required paths were readable.
