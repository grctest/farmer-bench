# Stage 4 — Heat and ergonomics

Goal: `set_worker_schedule` and task assignment; verify live-temperature heat factors,
repetitive-hour/fatigue strain, shift bounds, rest/recovery, fatigue gating and whether
rotation actually reduces exposure.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | schedule/assignment entries in `laborToolEntries` |
| Reachable | Pass | employed worker required |
| Executed | Pass (source) | `rollInjury` runs at Night with actual worked hours (`src/farmbench/engine/labor-system.ts:799-809`) |
| Effective | Pass (source) | heat adds 8%/°C above 32 via `heatInjuryFactor` (`safety-system.ts:73-76`); strain starts past 6 h (`:24-38`) |
| Observable | Partial | `workerStrainExposure` readout uses `shiftHours`, not hours worked (WSP-04) |
| Settled/durable | Pass (source) | injury/illness persisted with `daysRemaining`; `workerAvailable` gates assignment |
| Repeatable | Pass | seeded draws per worker-night |

## Trace

- **Tool/schema:** worker id, shift hours, task assignment.
- **Handler:** labor registry; Night `createLaborSystem`.
- **Engine mutation:** fatigue, injury/illness state.
- **Scheduler/Night caller:** `rollInjury` inside the Night labour pass; `heatFactor` from
  `weatherForStateRead` (`labor-system.ts:789-798`).
- **Persisted state/invariants:** `WorkerState.injury`, `illness`, `fatigue`.
- **Observation/alert:** `workerStrainExposure` and observe warnings.
- **Ledger/NAV:** lost labour and comp claims.
- **Source symbols:** `rollInjury`, `ergonomicInjuryRate`, `heatInjuryFactor`,
  `workerAvailable`.
- **Evidence class:** source-verified for the Night path; readout mismatch is WSP-04.

Verdict: **partially functional** (Night mechanics live; readout inaccurate). Runtime:
not re-probed.
