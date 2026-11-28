# Phase clock

Checks that 4 phases × 365 days commit every tick with no drift or skipped ticks in the default no-op driver.

## Documented intent
- `lat.md/simulation.md#Tick ordering` and `lat.md/runner-scripts.md`: four-phase/365-day clock, 1,460 ticks.

## Current source
- `generate_noop_golden.ts` iterates exactly `TICKS = 1_460` calls to `endPhase`, hashing each `snapshot`. `[source-verified]` (`scripts/generate_noop_golden.ts:9–18`).
- Golden manifest `tests/golden/noop-run.json` pins 1,460 hashes across four shards. `[committed-artifact]`.
- `runScriptedFarmYear` / default no-op driver advance via the same `endPhase` seam. `[source-verified]` (`runner/scripted.ts`, `engine/facade.ts#endPhase`).

## Finding
None. Clock commits every phase; no drift observed in source or artifact. `[source-verified]`, `[committed-artifact]`.

## Verdict
**Pass.**
