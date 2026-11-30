# Stage 10 — Failure modes

Scope: verify late/no_show, injury, quit, stale bedding, failed review and night overload fail specifically and remain recoverable. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-show/late | `noShowProbFor` (`task-assignments.ts`), `TASK_KIND_SPECS` | source-verified | state/reliability-derived |
| Injury/quit | private `rollInjury` (`labor-system.ts:184`), `resignationRisk` (`crew-morale.ts`), `resignedDay` | source-verified | availability removed |
| Stale bedding | `beddingStalenessPenaltyPerDay` (`care.ts:337`) | source-verified | real welfare loss |
| Failed review | `verifyTask` (`delegation.ts:268-272`) | source-verified | fails closed, owner-only for critical |
| Night overload | `nightWorkExposure` +5, recovery conditional (`labor-system.ts:1020-1030`) | source-verified | LW-03 |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | guard/duty/delegation tools |
| Registration / availability | public args + persisted state |
| Handler | guards precede mutation; specific rejection codes |
| Engine mutation | queued duties recoverable; no phantom chore |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | alerts name exact welfare/gate issue |
| Ledger/NAV settlement | no cash mint on rejection |
| Evidence class | source-verified (no runtime probe) |

## Findings

LW-03 (Medium), LW-06 (High, probe). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: missed duty stays queued and is reassigned; stale bedding raises welfare penalty.
- Negative: sub-skill specialty assignment and night overload reject without cash mint.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-03`, `LW-06`. No runtime provider or full suite was run.
