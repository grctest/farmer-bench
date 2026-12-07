# Stage 6: Tick-set assertion

Trace `assertSameSystemSet`: does a fixed-seed run before and after activation
use the identical system set?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | No tool; engine tick |
| Registration/availability | `runTick` accepts `expected`; facade and dispatcher both supply it |
| Handler | `assertSameSystemSet` (`engine/tick.ts:127-141`), invoked from `runTick` (`tick.ts:94-96`) |
| Engine mutation | Throws `TypeError` on a missing/extra system before any system runs |
| Scheduler/Night caller | Every phase tick through `runTick` |
| Persisted state/invariants | No state change on success; a mismatch aborts the tick |
| Observation/alert | Error propagates to the caller; no silent divergence |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/tick.ts#assertSameSystemSet`, `#runTick` |
| Evidence class | source-verified |

## What works

- `expected` is `standardSystemNames(systemOptions)` in the dispatcher
  (`dispatcher.ts:435`) and `standardSystemNames(defaultOptions)` in the facade
  (`facade.ts:332`), so the assertion compares against the same construction
  that produced the systems.
- The comparison is by name and rejects both subsets and extras
  (`tick.ts:134-140`), exactly the comparability guarantee in
  `lat.md/simulation.md#Tick ordering`.
- `validateSystemOrder` additionally rejects unknown, duplicate, or out-of-order
  systems (`tick.ts:144-163`).

## What is broken or missing

- None found. Because the expected set does not depend on active domains, a
  domain activation cannot make this assertion fail.

## Fix

None.
