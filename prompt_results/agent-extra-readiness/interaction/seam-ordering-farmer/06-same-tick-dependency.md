# Stage 6 — Same-tick dependency

Persona step: construct a case where agronomy changes trafficability and check whether the scheduler sees the new value in that same tick.

## Source-verified construction

Take one tick T with clock phases driven by `advancePhase` (`tick.ts:95-98`):

1. `state.fields[i].trafficable` enters T with value `V_{T-1}` (written by agronomy in tick T−1; initially from `buildStartingState`).
2. `scheduler` runs first (`tick.ts:99-101` + `systems.ts#createStandardSystems`), calls `runScheduler`, which gates on `field.trafficable === V_{T-1}` at `scheduler/index.ts:827`.
3. `agronomy` runs second, computes `trafficable` from current soil/weather at `agronomy.ts:956-970` and writes `V_T` at line 1058.
4. Nothing in T re-dispatches orders after step 3. Therefore the scheduler can never observe `V_T` within T.

The worst case is a field that dries out (or is drained) in T: agronomy sets `trafficable = true` in T, but an order paused in step 2 stays paused until tick T+1's scheduler pass. Conversely, a field that becomes saturated in T is still treated as trafficable in T's dispatch.

`lat.md/scheduler.md#Carry-over and resume` documents `resumeWeatherPausedOrders` re-validating gates, but that helper (`scheduler/index.ts:646-654`, `1328-…`) also runs inside the scheduler slot, before agronomy writes.

## Runtime probe (fixed seed 1)

Probe `createRun({seed:'1'})` → `createSession` → three `end_phase` calls → `get_fields` showed `F-001` trafficable stayed `true` while `soil.waterMm` moved 140 → 138.7. This seed does not cross the trafficability threshold, so the probe confirms state flow but does not itself prove the lag; the lag is **source-verified** by the read/write ordering above. No threshold-crossing probe was run (blocker: no fast public tool to saturate a field in one phase without direct state injection).

## Fix

Apply the shared-helper fix from `04`/`05`. Add a regression test that sets soil water above the trafficability threshold before one tick and asserts the scheduler pauses in that tick, then dries it and asserts resume in the *same* tick when the helper is used.
