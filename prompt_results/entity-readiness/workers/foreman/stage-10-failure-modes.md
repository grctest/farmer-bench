# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

Scope: verify no-show/injury/quit remove availability, work stays recoverable, and no path mints cash or crashes. `source-verified`; runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts`), `TASK_KIND_SPECS` (`:55`) | source-verified | seam/reliability-derived absence |
| Injury | private `rollInjury` (`labor-system.ts:184`), `workerAvailable` (`labor.ts:418`) | source-verified | injured foreman removed |
| Quit | `resignationRisk` (`crew-morale.ts`), `resignedDay` on `WorkerState` | source-verified | real attrition and state |
| Failed review | `verifyTask` (`delegation.ts:268-272`) | source-verified | fails closed, owner-only (FOR-01) |
| Full span/blocked op | `spanForManager` (`delegation.ts:84-85`), `FOREMAN_NOT_AUTHORISED` (`:622`) | source-verified | specific rejection, no mutation |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | chore/delegation/review tools |
| Registration / availability | public args + persisted state; no caller-forged availability |
| Handler | guards precede mutation; rejection leaves cash/state unchanged |
| Engine mutation | queued work reassignable to owner/other hand |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | seams persist; year-boundary proof absent (FOR-04) |
| Observation / alert | review backlog/morale/fatigue disclosed |
| Ledger/NAV settlement | wage hold released only by owner review |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-01 (Medium), FOR-04 (Medium), FOR-03 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: injured foreman's work stays queued and is reassigned to owner.
- Negative: foreman with a policy still gets `NOT_TASK_MANAGER` on failed critical work with no mutation.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FOR-03`, `FOR-04`. No runtime provider or full suite was run.
