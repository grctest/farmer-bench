# Stage 7: Safety, PPE and health

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional (FOR-03 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Injury roll | `rollInjury` private (`labor-system.ts:184`, caller `:941`) | source-verified | sets `WorkerState.injury` (FOR-03 citation drift) |
| Availability gate | `workerAvailable` (`labor.ts:270-277`) | source-verified | injured worker dropped from schedule |
| PPE/cert gates | `operatorQualifiedForOperation` (`scheduler/index.ts:372-377`), compliance notices | source-verified | spray certs required for hired spray; foreman blocklist still applies |
| Fatigue interaction | `fatigueGainForHours` (`labor.ts:107-109`), injury draw | source-verified | fatigue accrues and feeds risk |
| Queued recovery | `get_task_queue`/`delegate_work_order` | source-verified | injured foreman's delegated work stays queued for owner/another hand |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `rest_worker`/`rest_until_fit` and safety tools registered once; injury is seeded at Night. |
| Reachable | Injured foreman cannot be bound via `workerAvailable`; no caller-forged injury value. |
| Executed | Night injury roll → persisted `WorkerState.injury`; scheduler gate fails closed. |
| Effective | Injured foreman does not silently complete work; queued work has an owner/other-hand reassignment path. |
| Observable/recoverable | `get_worker_exposure` publishes injury/fatigue; recovery named by tools/alerts. |
| Settled/durable | Injury state persists on `WorkerState` through Night. |
| Repeatable/economical | Deterministic seeded injury draw; no run executed. |

## Stage-specific trace

`rollInjury` is module-private (`labor-system.ts:184`) with a live caller at `:941` — FOR-03 is a citation issue, not a dead mechanic. When injury is set, `workerAvailable` returns false (`labor.ts:273`) and `operatorQualifiedForOperation` re-checks availability at every progress tick (`scheduler/index.ts:293-294`), so an injured foreman's queued work does not silently complete.

## Stage findings and fixes

FOR-03 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a seeded injury sets `WorkerState.injury` and the foreman is dropped from `workerAvailable`.
- Negative: a safe draw leaves no injury; an injured foreman's delegated work stays queued with a specific recovery tool.
- Probe status: **not run**.
