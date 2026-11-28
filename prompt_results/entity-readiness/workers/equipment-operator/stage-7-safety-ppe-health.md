# Stage 7: Safety, PPE and health

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified; private helper citation Low. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Injury roll | `rollInjury` private (`labor-system.ts:184`, caller `:941`) | source-verified | sets `WorkerState.injury` |
| Availability gate | `workerAvailable` (`labor.ts:270-277`) | source-verified | injured/exhausted operator dropped |
| Spray PPE/cert gate | `scheduler/index.ts:372-377`, compliance notices | source-verified | both certs before spray work order |
| Cold start / calibration risk | `machinery-system.ts:320,401-423,810,1259,1727` | source-verified | failure/delay risk visible (OPE-04) |
| Fatigue/injury interaction | `fatigueGainForHours` (`labor.ts:107-109`), `rollInjury` hazard | source-verified | fatigue feeds risk |
| No silent completion | `workerAvailable` rechecked each progress tick (`scheduler/index.ts:293-294`) | source-verified | injured/exhausted operator does not complete work |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `rest_worker`, `rest_until_fit`, repair/calibrate tools registered once. |
| Reachable | Injury/calibration/cold-start are state/seam-derived, not caller-forged. |
| Executed | Night injury roll → persisted seam; scheduler gate fails closed on injury/fatigue. |
| Effective | Blocked operator work stays queued with a named enabling tool; machine risk changes wear/loss. |
| Observable/recoverable | Observation publishes fatigue/certs/hours/calibration; alerts name rest/certify/repair tools. |
| Settled/durable | Injury and machine state persist through Night. |
| Repeatable/economical | Deterministic seeded risk; no run executed. |

## Stage-specific trace

`coldStartFailureRisk` and `calibrationOverdue` are consumed in `machinery-system.ts` (`:320,810,1002,1259,1727`), with `coldStartRiskPct` published in machine views (`:401-423`) — OPE-04 attribution drift, not a dead mechanic. `rollInjury` is module-private (OPE-05 citation drift) with a live Night caller. An injured or exhausted operator cannot silently complete work because availability is rechecked at progress (`scheduler/index.ts:293-294`).

## Stage findings and fixes

OPE-04 (Low), OPE-05 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a certified, rested operator binds spray work with a calibrated machine and no cold-start delay.
- Negative: an injured operator returns a specific exhaustion code; overdue calibration raises the published penalty.
- Probe status: **not run**.
