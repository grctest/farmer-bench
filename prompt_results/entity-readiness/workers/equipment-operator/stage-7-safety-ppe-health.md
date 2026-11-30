# Stage 7 — Safety, PPE and health

Scope: verify injury/exhaustion gate work, spray PPE/certs enforced, and cold-start/calibration risk is real and visible. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Injury roll | private `rollInjury` (`labor-system.ts:184`, live caller near `:941`) | source-verified | sets `WorkerState.injury` |
| Availability gate | `workerAvailable` (`labor.ts:418-425`) | source-verified | injured/exhausted operator dropped |
| Spray PPE/cert gate | `scheduler/index.ts:372-377`, compliance notices | source-verified | both certs before spray binding |
| Cold-start/calibration | `machinery-system.ts:320,401-423,810,1259,1727`, `scheduler/machine-capability.ts:235` | source-verified | risk/penalty live (OPE-04) |
| Fatigue/injury interaction | `fatigueGainForHours` (`labor.ts:136-141`), injury hazard | source-verified | fatigue feeds risk |
| No silent completion | availability rechecked each progress tick (`scheduler/index.ts`) | source-verified | injured/exhausted operator does not complete work |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `rest_worker`, `rest_until_fit`, repair/calibrate tools |
| Registration / availability | state/seam-derived, not caller-forged |
| Handler | Night injury roll → persisted seam; scheduler gate fails closed |
| Engine mutation | blocked work stays queued; machine risk changes wear/loss |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | injury and machine state survive ticks |
| Observation / alert | observation publishes fatigue/certs/hours/calibration; alerts name rest/certify/repair |
| Ledger/NAV settlement | comp claim posted when covered |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-04 (Low), OPE-05 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: certified rested operator binds spray with calibrated machine and no cold-start delay.
- Negative: injured operator returns `OPERATOR_EXHAUSTED`; overdue calibration raises published penalty.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-04`, `OPE-05`. No runtime provider or full suite was run.
