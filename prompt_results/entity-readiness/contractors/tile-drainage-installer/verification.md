# Verification - tile drainage installation

## Method

Source-only audit of `/workspace/farmer-bench` under the re-run rules: no tests, no check chain, no live provider, no runtime probe, no writes outside this target folder.

Recorded setup for a future authorised probe (not executed): seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Evidence classes

- **source-verified** - all verdicts and findings.
- **committed-artifact** - not used as authority; the previous contents of this folder were replaced.
- **runtime-probed** - none; runtime behavior is **not re-probed**.
- **historical** - re-derived. The prior "durable drainage effect resolved" holds for the immediate path, but the Night path's failure handling (`TD-01`) and the NAV treatment (`TD-03`) are not resolved in current source.

## Sources read

- `lat.md/`: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `land-water.md`, `crop-operations.md`, `weather.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- `src/farmbench/engine/`: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `tile-drainage.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `spatial/grid-tick.ts`, `state/invariants-extra.ts`, `state/record-state.ts`.
- `src/farmbench/tools/`: `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry/field-work.ts`, `registry/observability.ts`, `registry/foundation.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/runner/dispatcher.ts`.

`lat search` returned no results; direct reads and `grep` were used.

## Arithmetic spot checks

- Ceiling: `12000 * 2.5 = 30000` c/acre.
- Pool band: `round(12 * 0.85) = 10` to `round(12 * 1.15) = 14` crew-days.
- Standing: 0 -> 0.8, 50 -> 1.0, 100 -> 1.2.
- Quote divergence: 95,000 (market) vs 12,000-30,000 (charged) = 3.17x-7.92x.
- NAV: a completed tile job lowers cash by the locked cost; `structures` NAV adds 0 because no `structures[]` entry exists.

## Environment limitations

None. No EIO error occurred.

## What this audit does not establish

- Runtime success of any call.
- Whether the drainage benefit over multiple years repays 12,000-30,000c/acre; no seeded run.
