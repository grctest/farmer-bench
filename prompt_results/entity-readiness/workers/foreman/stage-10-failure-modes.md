# Stage 10: Failure modes — no-show, injury, quit, failed review, gate rejection

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Partially functional (FOR-01, FOR-04).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:422`), `reliabilityScoreFor`, `TASK_KIND_SPECS` (`:55`) | source-verified | seam/reliability-derived absence |
| Injury | `rollInjury` private (`labor-system.ts:184`), `workerAvailable` (`labor.ts:270`) | source-verified | injured foreman removed from schedule |
| Quit | `resignationRisk` (`crew-morale.ts:13`), `resignedDay` on `WorkerState` | source-verified | real attrition risk and state |
| Failed review | `verifyTask` (`delegation.ts:268-272`) | source-verified | fails closed, owner-only (FOR-01) |
| Full span / blocked operation | `spanForManager` (`delegation.ts:84-85`), `FOREMAN_NOT_AUTHORISED` (`:622`) | source-verified | specific rejection, no mutation |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | All failure codes from the registered chore/delegation/review tools. |
| Reachable | Public args + persisted state; no caller-forged availability. |
| Executed | Guards precede mutation; rejection leaves cash/state unchanged. |
| Effective | Queued work has owner/other-hand recovery; wage hold released only by owner review. |
| Observable/recoverable | Specific codes; observation discloses review backlog, morale, fatigue. |
| Settled/durable | Seams persist; runtime year-boundary proof absent (FOR-04). |
| Repeatable/economical | Deterministic guards; no run executed. |

## Stage-specific trace

`noShowProbFor` reads `workerSeams.noShowProb` or `1 − reliability` (`task-assignments.ts:422-428`), bounded 0–1. `resignationRisk` is fatigue/100 plus 0.25 when pay is late (`crew-morale.ts:13-17`), and `WorkerState.resignedDay` persists the quit. None of these paths mint cash or crash; failed critical review remains owner-only (FOR-01) with wage hold as the economic consequence.

## Stage findings and fixes

FOR-01 (Medium), FOR-04 (Medium), FOR-03 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an injured foreman's work stays queued and is reassigned to the owner.
- Negative: a foreman with a policy still gets `NOT_TASK_MANAGER` on failed critical work with no mutation.
- Probe status: **not run**.
