# Stage 4 - Heat and ergonomics (schedules, strain, fatigue)

Verdict: **Partially functional** - schema hides schedule arguments. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | **fail** | `set_worker_schedule` is registered (`src/farmbench/tools/registry/labor.ts:946`) but its description mentions only `escalationContact`; `src/farmbench/tools/registry.ts#fallbackInputSchema` + `mutationToolArgKeys` keep only description words, so `shiftHours`, `timeOffDays` and `housing` never reach the provider schema even though the handler reads them (lines 955, 994). |
| Reachable | pass | `workerId` must name an employed worker. |
| Executed | pass | The handler bounds `shiftHours` to (0,12], `timeOffDays` to 0..60 and `housing` to provided/none, then writes the worker record. |
| Effective | pass | `shiftHours` and `timeOffDays` feed `workerAvailable` and the fatigue cascade; heat factor uses live weather.
| Observable / recoverable | pass | `VALIDATION_ERROR` names the field and allowed range; `UNKNOWN_WORKER` names the worker. |
| Settled / durable | pass | Worker record persists; no cash moves. |
| Repeatable / economical | pass (technical) | Re-scheduling is idempotent per worker. |

## Trace

- Tool: `set_worker_schedule {workerId, shiftHours?, timeOffDays?, housing?, escalationContact?}`.
- Registration/availability: `laborToolEntries`; no phase lock beyond `M/A/E`.
- Handler: `invoke` -> worker map update at labor.ts:994-1020.
- Engine mutation: `WorkerState.shiftHours`, `timeOffDays`, `housing`.
- Night caller: fatigue recovery and `workerAvailable` checks.
- Persisted state/invariants: worker fields under labour invariants.
- Observation/alert: `get_worker_performance`, `get_safety_status` strain rows.
- Ledger/NAV: none.
- Exact symbols: `set_worker_schedule`, `fallbackInputSchema`, `mutationToolArgKeys`, `heatInjuryFactor`, `workerStrainExposure`.

## Notes

The engine supports rotation and rest; the public schema does not (WS-03). A provider can still set `escalationContact`, which is the only documented argument.
