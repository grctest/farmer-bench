# Stage 3: Phase capacity

Trace `phaseCapacity`: does the per-phase slot count reflect the computed
resources and change when capacity grows?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_action_capacity`, scheduler tick |
| Registration/availability | Always available |
| Handler | `phaseCapacity` (`engine/scheduler/capacity.ts:432-478`) |
| Engine mutation | None |
| Scheduler/Night caller | `runScheduler` (`scheduler/index.ts:761`), tool (`scheduler.ts:212`) |
| Persisted state/invariants | Reads clock phase and daylight |
| Observation/alert | Crew/machine/truck hours published |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` |
| Evidence class | source-verified |

## What works

- `crewHours`, `machineHours` and `truckHours` are window hours multiplied by
  the derived resource counts (`:471-476`), so adding a machine or hand raises
  the relevant hours.
- Daylight overlap and `nightLights` gate `fieldHours` (`:458-465`).
- Invalid resources throw rather than silently clamping (`:436-457`).

## What is broken or missing

- The dispatcher computes `phaseCapacity(...)` at session creation and discards
  the result (`runner/dispatcher.ts:395-398`), a dead computation (F03-3).

## Fix

See F03-3.
