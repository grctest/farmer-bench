# Verification - custom spraying

## Method

Source-only audit of `/workspace/farmer-bench` under the re-run rules: no tests, no check chain, no live provider, no runtime probe, no writes outside this target folder.

Recorded setup for a future authorised probe (not executed): seed `42`, ruleset `realism_v1`, default standard-difficulty opening state (`createRun`, standard diversified farm), horizon 365 days.

## Evidence classes

- **source-verified** - all verdicts and findings here.
- **committed-artifact** - not used as authority; previous contents of this folder were replaced.
- **runtime-probed** - none; runtime behavior is **not re-probed**.
- **historical** - prior claims were re-derived: the 9-week scan claim is corrected to 8 weeks; the immediate spray bypass and the window-timing issue reproduce in current source.

## Sources read

- `lat.md/`: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crop-operations.md`, `crops.md`, `compliance-trade.md`, `community-welfare.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`.
- `src/farmbench/engine/`: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `labor-system.ts`, `reputation.ts`, `crop-operations.ts`, `crop-completion.ts`, `observe-views.ts`, `observe-alerts.ts`, `observe.ts`, `scoring.ts`, `state/invariants-extra.ts`, `state/record-state.ts`.
- `src/farmbench/tools/`: `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry-work-orders.ts`, `registry/field-work.ts`, `input-schema-fallbacks.ts`, `registry.ts`.
- `src/farmbench/runner/dispatcher.ts`.

`lat search` returned no results in this workspace; navigation used direct reads and `grep`.

## Arithmetic spot checks

- Ceiling: `900 * 2.5 = 2250` c/acre.
- Pool band: `round(40 * 0.85) = 34` to `round(40 * 1.15) = 46` crew-days.
- Standing: 0 -> 0.8, 50 -> 1.0, 100 -> 1.2.
- Physical-cap example: 5 free crew-days advertised as 6 at score 100.

## Environment limitations

None. No EIO error occurred; every path used was readable.

## What this audit does not establish

- Runtime success of any call.
- Economic viability of the 900-2,250c/acre rate; no seeded run.
