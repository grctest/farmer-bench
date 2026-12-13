# Verification - custom trucking

## Method

Source-only audit of `/workspace/farmer-bench` under the re-run rules: no tests, no check chain, no live provider, no runtime probe, no writes outside this target folder.

Recorded setup for a future authorised probe (not executed): seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Evidence classes

- **source-verified** - all verdicts and findings.
- **committed-artifact** - not used as authority; prior contents of this folder were replaced.
- **runtime-probed** - none; runtime behavior is **not re-probed**.
- **historical** - prior claims were re-derived. The prompt's inherited `dist-fuel` caveat was checked only at the formula level: `truckLoadsForBushels` derives loads from bushels/capacity (`src/farmbench/engine/elevator.ts:91-99`) and `freightCostCents` charges `distanceKm * loads * centsPerKm` (`elevator.ts:102-115`). That is full one-way distance per load by construction; whether that is a double-charge depends on the intended round-trip model, which I cannot settle source-only. It is recorded as an open question, not a finding.

## Sources read

- `lat.md/`: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `marketing-channels.md`, `crop-operations.md`, `compliance-trade.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- `src/farmbench/engine/`: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `scheduler/index.ts`, `task-assignments.ts`, `crop-haul.ts`, `crop-quality.ts`, `elevator.ts`, `state/invariants-extra.ts`, `state/record-state.ts`.
- `src/farmbench/tools/`: `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry/logistics.ts`, `registry/foundation.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/runner/dispatcher.ts`.

`lat search` returned no results; direct reads and `grep` were used.

## Arithmetic spot checks

- Ceiling: `900 * 2.5 = 2250` c/acre.
- Pool band: `round(50 * 0.85) = 43` to `round(50 * 1.15) = 58` crew-days.
- Standing: 0 -> 0.8, 50 -> 1.0, 100 -> 1.2.
- Hint/physical example: 5 free crew-days advertised as 6 at score 100.

## Environment limitations

None. No EIO error occurred.

## What this audit does not establish

- Runtime success.
- Whether buying truck crew capacity alone is economically useful; the real move is a separate delivery path with its own freight.
