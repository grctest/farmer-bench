# Stage 7 — Safety, PPE and health

Scope: verify injury removes the field worker, queued work remains recoverable, and nightly recovery applies only to survivors. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Injury roll | private `rollInjury` (`labor-system.ts:184`, live caller near `:941`) | source-verified | sets `WorkerState.injury` |
| Availability gate | `workerAvailable` (`labor.ts:418-425`) | source-verified | injured hand dropped |
| Fatigue interaction | `fatigueGainForHours` (`labor.ts:136-141`), injury hazard | source-verified | fatigue feeds risk |
| Recovery | Night pass (`labor-system.ts:1015-1044`) | source-verified | 12 on survivors; injured/night-exposed handled separately |
| Field PPE | no field-specific PPE gate beyond generic safety systems | source-verified | generic compliance notices apply |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `rest_worker`, `schedule_safety_inspection` |
| Registration / availability | labor registries; injury seeded at Night |
| Handler | Night injury roll → persisted seam |
| Engine mutation | scheduler gate fails closed on injury |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | injury notice specific; recovery named |
| Ledger/NAV settlement | comp claim posted when covered |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-04 (conditional recovery). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: seeded injury sets `WorkerState.injury` and drops the hand from `workerAvailable`.
- Negative: safe draw applies no injury; injured hand's queued work stays recoverable.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-04`. No runtime provider or full suite was run.
