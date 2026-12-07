# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that every
enterprise's orders make progress, or is arbitration cosmetic?

**Verdict: Partially functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_observation`, work-order/capacity views |
| Registration/availability | Live |
| Handler | `runScheduler` + observation views |
| Engine mutation | Real progress/completion settlement |
| Scheduler/Night caller | Every phase |
| Persisted state/invariants | Orders, ledger effects and notices persist |
| Observation/alert | Priorities, enterprise ids and queue notices visible |
| Ledger/NAV | Fuel, wear, seed and completion effects post to the ledger |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/observe-views.ts` |
| Evidence class | source-verified; runtime not re-probed |

## What works

- Arbitration is not cosmetic: the same helpers the docs name are on the live
  path and orders settle through `advanceWorkOrder`.

## What is broken or missing

- No fixed-seed season was executed, so per-enterprise progress over 365 days is
  not observed.
- Enterprise-level accounting of progress is weakened by the `fieldId` default.

## Fix

See F02-2. An authorized `--seed 1` run would be needed to observe per-enterprise
completion counts.
