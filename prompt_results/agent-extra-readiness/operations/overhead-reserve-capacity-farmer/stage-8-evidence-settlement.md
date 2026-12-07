# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show the reserve constraining dispatch in settled work, or is reported capacity cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Capacity payload and queue statuses. |
| Reachable | Yes | Every phase. |
| Executed | Not re-probed | No runtime probe authorized. |
| Effective | Source-verified | `index.ts` 758-778. |
| Observable | Yes | `availableCrewHours`, `schedulableCrew`, `queued`. |
| Settled/durable | Yes | Work-order status in `FarmState`. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Tool/schema:** `get_action_capacity`.
- **Handler:** `scheduler.ts`, 198-335.
- **Engine mutation:** binding/queueing of work orders (`index.ts`, 775-780).
- **Scheduler/Night caller:** `createSchedulerSystem` -> `runScheduler`.
- **Persisted state/invariants:** `WorkOrderState.status` and bindings.
- **Observation/alert:** queued counts and phase-capacity reason.
- **Ledger/NAV:** fuel/wear postings by the scheduler.
- **Source symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Evidence class:** source-verified; runtime not collected.

## Result

Not verifiable at runtime in this audit. Source arithmetic shows the reserve reduces `crewHoursBudget` and can zero `bookingCrewSlots`, which forces queueing, so the reported capacity is not cosmetic. A `--seed 1` 365-day probe comparing queued-vs-active orders while varying hires is the needed runtime evidence.
