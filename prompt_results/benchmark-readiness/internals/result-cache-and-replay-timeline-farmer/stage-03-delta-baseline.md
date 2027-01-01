# Stage 03 — Delta baseline

## Promise

`observationWithSessionContext` returns only changes for `mode:'delta'`, and only for read-only tools.

## Observed

`src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` calls `findTool(name)` and `isReadOnlyTool(tool)`; non-read-only tools return data untouched. For read-only non-`get_observation` tools it applies observability only. For `get_observation` it injects the current-day transcript, applies observability, stores the projected view in a `WeakMap<ToolSession, Observation>`, and on `mode:'delta'` returns `observationDelta(previous, projected)` plus telemetry.

Probe:
```
obs1 true OK transcript 1
delta1 keys date,day,fromTick,navBasis,phase,phaseLocks,rawStateHash,rounds,stateHash,stateHashFamily,toTick,yearIndex
obs2 ok true phase afternoon stateHash changed true
```
After moving the clock, a new full observation reflected the new phase and hash; a delta request returned a delta-shaped object with `fromTick`/`toTick` and no full state.

## Verdict

**Works.** Read-only gating and delta projection are live.

## Fix

None.
