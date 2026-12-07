# Stage 5 — System-set invariance

Trace `assertSameSystemSet`; confirm the pivot does not change the tick-system set.

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `assertSameSystemSet` |
| Registration/availability | `tick.ts:127`; called at `tick.ts:95` |
| Handler | `runTick` |
| Engine mutation | throws on mismatch |
| Scheduler/Night caller | `facade.ts:344` |
| Persisted state/invariants | none |
| Observation/alert | none |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/tick.ts:94-96`, `127-141` |
| Evidence class | source-verified |

## Trace

`assertSameSystemSet` compares supplied system names to the expected set and throws on missing/extra (`tick.ts:127-141`). It runs on every `runTick` that receives `expected` (`tick.ts:94-96`), which the facade supplies as `standardSystemNames(defaultOptions)` (`facade.ts:330-332`).

The system set is assembled by `createStandardSystems(options)` (`systems.ts:163`) from immutable session options, not from farm state: domain activation never adds or removes a system. In tool runs `options.animals` is always the catalog (`dispatcher.ts:410`), so the livestock system is present before and after the pivot. A pivot therefore cannot change the tick-system set, and the assertion holds.
