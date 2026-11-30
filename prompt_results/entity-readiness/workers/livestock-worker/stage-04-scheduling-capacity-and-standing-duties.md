# Stage 4 — Scheduling, capacity and standing duties

Scope: verify `setStandingDuty` writes a closed duty vocabulary, hours are budgeted, and night-work exposure is real. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Standing duties | `setStandingDuty` (`workforce.ts`), `CARE_TASKS` (`care.ts:19-38`) | source-verified | closed vocabulary feed/water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/dispose/vet |
| Bedding welfare | `daysSinceBedding`, `beddingStalenessPenaltyPerDay` (`care.ts:219,337`) | source-verified | >7 days creates welfare loss |
| Night-work exposure | +5/night chore; recovery −12 conditional (`labor-system.ts:1020-1030`) | source-verified | charged at Night (LW-03) |
| Fatigue/hours | `updateWorkerDay` (`labor.ts:144-164`), `capacityResourcesForState` | source-verified | duty hours budgeted |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `setStandingDuty` (workforce registry) |
| Registration / availability | workforce registry; single entry |
| Handler | duty array persisted on worker seam |
| Engine mutation | duty hours feed `updateWorkerDay`; night exposure debited |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | duties/bedding age/night exposure published |
| Ledger/NAV settlement | duty hours feed wage accrual |
| Evidence class | source-verified (no runtime probe) |

## Findings

LW-03 (Medium). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a standing feed duty runs daily and changes herd state; bedding older than 7 days raises welfare penalty.
- Negative: night-exposed hand does not get −12 conditional recovery.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-03`. No runtime provider or full suite was run.
