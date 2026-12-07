# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that purchases
rebind slots and raise throughput, or is capacity cosmetic?

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_action_capacity`, purchase tools, `end_phase` |
| Registration/availability | Live |
| Handler | `capacityResourcesForState` / `runScheduler` |
| Engine mutation | Real state-derived resources |
| Scheduler/Night caller | Every phase |
| Persisted state/invariants | Machinery and labour persist in `FarmState` |
| Observation/alert | Capacity readout matches dispatch derivation |
| Ledger/NAV | Purchases and work settle through the ledger |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Evidence class | source-verified; runtime not re-probed |

## What works

- Capacity is not cosmetic: the same live derivation drives both the readout
  and dispatch, and purchases mutate the state it reads.

## What is broken or missing

- No fixed-seed season was run, so the throughput lift is inferred from source,
  not observed.
- The empty-fleet fallback can over-report machines.

## Fix

See F03-1. An authorized `--seed 1` before/after run would confirm dispatch
counts.
