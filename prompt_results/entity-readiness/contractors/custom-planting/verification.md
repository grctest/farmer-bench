# Verification - custom planting

## Method

Source-only audit of `/workspace/farmer-bench` under the re-run rules: no tests, no check chain, no live provider, no runtime probe, no writes outside this target folder.

Recorded setup for a future authorised probe (not executed): seed `42`, ruleset `realism_v1`, default standard-difficulty opening (`createRun`, standard diversified farm), horizon 365 days.

## Evidence classes

- **source-verified** - all verdicts and findings.
- **committed-artifact** - not used as authority; the previous contents of this folder were replaced.
- **runtime-probed** - none; runtime behavior is **not re-probed**.
- **historical** - re-derived. The prior "no High or Critical finding is open" note is not adopted: the shared no-drawdown defect and the uncalled parity authority are recorded as `PL-01` and `PL-08`.

## Sources read

- `lat.md/`: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `catalog-domains.md`, `catalog.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- `src/farmbench/engine/`: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `crop-zones.ts`, `crop-completion.ts`, `application-constraints.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `state/invariants-extra.ts`, `state/record-state.ts`.
- `src/farmbench/tools/`: `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry-work-order-planting.ts`, `registry-work-orders.ts`, `registry/foundation.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/runner/dispatcher.ts`.

`lat search` returned no results; direct reads and `grep` were used.

## Arithmetic spot checks

- Ceiling: `3200 * 2.5 = 8000` c/acre.
- Pool band: `round(30 * 0.85) = 26` to `round(30 * 1.15) = 35` crew-days.
- Standing: 0 -> 0.8, 50 -> 1.0, 100 -> 1.2.
- Hint/physical example: 5 free crew-days advertised as 6 at score 100.

## Environment limitations

None. No EIO error occurred.

## What this audit does not establish

- Runtime success.
- Whether a hired planting is economically better than owning a planter; no seeded run.
