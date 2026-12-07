# Stage 4 — Producer system

Trace `createAgronomySystem`; confirm it writes the state (for example trafficability) that the scheduler consumes in the same tick.

## Verdict: Functional as a producer (but it runs after the consumer)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | tick system `agronomy` |
| Registration/availability | registered in `systems.ts:187` (`createAgronomySystem(10, …)`) |
| Handler | `createAgronomySystem().run` (`agronomy.ts:1209-1215`) |
| Engine mutation | sets `trafficable` on each field (`agronomy.ts:1412-1416`, `1498-1506`) |
| Scheduler/Night caller | runs inside `runTick` at canonical index 4 |
| Persisted state/invariants | `state.fields[].trafficable` |
| Observation/alert | surfaced by stage 1 views |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/agronomy.ts:1208-1216` |
| Evidence class | source-verified |

## Trace

`trafficable = !floodActive && (soilTrafficable || trafficOverride)` where `soilTrafficable = isTrafficable(cropNutrients.soil) || tileReopensField(...)` (`agronomy.ts:1400-1416`), and it is written into the updated field at `:1506`. This is the producer. Because agronomy is canonical index 4 and scheduler index 3, the write lands *after* the consumer has already run in the same tick (stage 2).
