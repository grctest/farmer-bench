# Stage 7 — Safety, PPE and health

Scope: verify injury can remove the foreman and delegated work stays queued rather than silently completing. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Injury roll | private `rollInjury` (`labor-system.ts:184`, live caller near `:941`) | source-verified | sets `WorkerState.injury` (FOR-03 citation drift) |
| Availability gate | `workerAvailable` (`labor.ts:418-425`) | source-verified | injured worker dropped from schedule |
| PPE/cert gate | `operatorQualifiedForOperation` (`scheduler/index.ts:372-377`) | source-verified | spray certs for hired operators; blocklist still applies |
| Fatigue interaction | `fatigueGainForHours` (`labor.ts:136-141`), injury draw | source-verified | fatigue feeds risk |
| Queued recovery | `get_task_queue`, `delegate_work_order` | source-verified | injured foreman's work reassignable |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `rest_worker`/`rest_until_fit`, safety tools |
| Registration / availability | dispatcher/observe registries; injury seeded, not caller-forged |
| Handler | Night injury roll → persisted `WorkerState.injury` |
| Engine mutation | scheduler gate fails closed at bind and progress |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | injury state survives ticks |
| Observation / alert | readiness view publishes injury/fatigue; recovery named |
| Ledger/NAV settlement | comp claim posted to insurance/cash when covered |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-03 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: seeded injury sets `WorkerState.injury` and drops the foreman from `workerAvailable`.
- Negative: safe draw applies no injury; injured foreman's delegated work stays queued.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FOR-03`. No runtime provider or full suite was run.
