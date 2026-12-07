# Stage 1: Orientation

Do observation tools surface current capacity resources, dispatch slots and
idle capacity before any purchase?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_action_capacity` (`tools/registry/scheduler.ts`), `get_observation` |
| Registration/availability | Always registered |
| Handler | `capacityResourcesForState` + `phaseCapacity` in the tool (`scheduler.ts:199-212`) |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | Reads live machinery, labour, wellbeing |
| Observation/alert | Capacity view reports resource counts and phase slots (`scheduler.ts:212-285`) |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/tools/registry/scheduler.ts#get_action_capacity`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Evidence class | source-verified |

## What works

- The tool derives resources from live state rather than a constant, and the
  same derivation feeds dispatch, so pre-purchase and post-purchase readouts are
  comparable.
- Machine, crew and truck slots plus crew hours are visible before investing.

## What is broken or missing

- Nothing at this stage.

## Fix

None.
