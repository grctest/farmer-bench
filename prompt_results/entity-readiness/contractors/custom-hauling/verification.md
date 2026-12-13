# Verification - custom hauling

## Method

Source-only audit of `/workspace/farmer-bench` under the re-run rules: no tests, no check chain, no live provider, no runtime probe, no writes outside this target folder.

Recorded setup for a future authorised probe (not executed): seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Evidence classes

- **source-verified** - all verdicts and findings.
- **committed-artifact** - not used as authority.
- **runtime-probed** - none; runtime behavior is **not re-probed**.
- **historical** - the prior HL-01 claim that the immediate haul "moves grain" was re-derived and is not supported by current source: the haul branch only validates and the only field-effect branches are harvest, spray, tiling and till. What remains is a misleading response payload (`HU-02`).

## Sources read

- `lat.md/`: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `community-welfare.md`, `compliance-trade.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- `src/farmbench/engine/`: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `scheduler/index.ts`, `task-assignments.ts`, `state/invariants-extra.ts`, `state/record-state.ts`.
- `src/farmbench/tools/`: `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry/logistics.ts`, `registry/foundation.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/runner/dispatcher.ts`.

`lat search` returned no results; direct reads and `grep` were used.

## Arithmetic spot checks

- Ceiling: `700 * 2.5 = 1750` c/acre.
- Pool band: `round(60 * 0.85) = 51` to `round(60 * 1.15) = 69` crew-days.
- Standing: 0 -> 0.8, 50 -> 1.0, 100 -> 1.2.
- Hint/physical example: 5 free crew-days advertised as 6 at score 100.

## Environment limitations

None. No EIO error occurred.

## What this audit does not establish

- Runtime success.
- That buying haul crew capacity alone is economically useful; the real move is a separate delivery path.
