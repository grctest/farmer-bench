# Stage 7 — Long-season check

## Question

Does a fixed-seed 365-day season keep state decoupled from catalog edits throughout?

## Intended contract (docs)

`lat.md/core-primitives.md#Calendar:25-29` fixes 365 days × 4 phases = 1460 ticks; `lat.md/simulation.md#Tick ordering:13-17` fixes one canonical system order; `lat.md/design-decisions.md#Immutable state:19-23` says states spread into new objects instead of mutating. Together these should mean catalog data cannot accumulate aliases across the season.

## What works

- The persona completed all 1460 phase calls on `--seed 1`: `end_phase:OK` ×1095 and `end_day:OK` ×365, `advancingCalls: 1460`. Final clock `yearIndex: 1, day: 1, phase: morning, ticks: 1460`, which matches the CLI `bun run farmbench run --seed 1` result (`steps: 1460`, `finalHash: 284b2217…`).
- State hashes advance across checkpoints (`4c4cb8e5… → 5a5d6dc8… → b50c8cce… → a4216b2f… → 284b2217…`), so the season is not a no-op.
- Cash falls from 10,000,000 to 8,240,845 over the year (observation `cashCents`; no profitability claim is made — profitability is out of scope per prompt §5).

## What is broken or missing for an AI agent

- **Shared catalog references appear and grow across the season.** Checkpoints: `t0: 0`, `t365: 1`, `t730: 1`, `t1095: 3`, `t1460: 3`. The alias path is always `state.events[i].affectedSystems ← catalog.events.events[j].affected_systems` (stage 3/5). A catalog edit made late in the season mutates up to three stored event records.
- **The guard never fires during the season.** All 1460 calls returned OK despite the alias; `assertNoCatalogReferences` would throw from tick ~101 onward but is not invoked anywhere in the tick or commit path.
- **The recorded catalog hash never changes** (`finalCatalogHash: 22b2ffe4…`), even as the run's state gains live catalog objects. An agent comparing provenance would see a clean, unchanged bundle identity while state is contaminated.

## Fix

1. Copy the catalog array in `events.ts:137` (stage 3); then assert `sharedCatalogReferences === 0` at each checkpoint in a seed-1 regression test.
2. Invoke the guard on validating ticks in `endPhase` (`facade.ts:266-272`) so a mid-season alias fails loudly instead of accumulating.
3. Add a season-level probe that, at days 90/180/270/365, edits a catalog register in place and asserts state bytes and `stateHash` do not change.

## Evidence citations

`src/farmbench/engine/events.ts#createEventSystem:137`; `src/farmbench/engine/facade.ts#endPhase:232-289`; `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `--seed 1` probes `season.checkpoints.*`, `season.advanceCodes`, `season.finalSharedCatalogRefs`, and CLI `bun run farmbench run --seed 1`.
