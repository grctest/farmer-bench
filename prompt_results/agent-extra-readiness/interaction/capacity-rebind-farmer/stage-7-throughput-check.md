# Stage 7: Throughput check

Confirm more orders actually dispatch and settle after the purchase, not merely
a displayed larger number.

**Verdict: Partially functional (mechanism verified, not observed).**

| Field | Evidence |
| --- | --- |
| Tool/schema | `end_phase`, `get_observation` |
| Registration/availability | Live |
| Handler | `runScheduler` dispatch loop |
| Engine mutation | `availableSlots` gates the dispatch loop (`scheduler/index.ts:767-780`); `advanceWorkOrder` settles progress (`:1039-1099`) |
| Scheduler/Night caller | Every phase |
| Persisted state/invariants | Progress and effects persisted |
| Observation/alert | Progress/completion visible |
| Ledger/NAV | Fuel/wear for dispatched orders |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Evidence class | source-verified |

## What works

- Slots are consumed by the dispatch loop, so a larger machine/crew count raises
  the number of orders that can bind and progress in the same window.
- Dispatch is not notice-only: bound orders call `advanceWorkOrder`.

## What is broken or missing

- The phantom-slot fallback (F03-1) can also inflate throughput after the fleet
  is emptied.
- No runtime before/after dispatch count was measured.

## Fix

See F03-1.
