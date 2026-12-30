# 07 — Safety, PPE and health

**Stage verdict: Partially functional (source-verified).**

## Trace

| Step | Symbol / behaviour |
|---|---|
| Injury | `rollInjury` (`labor-system.ts:246`, private) is called in the Night worker loop with `updateWorkerDay` hours and `heatInjuryFactor`; fatigue raises risk. A `WorkerInjuryState` is persisted and `WORKER_INJURY` emitted. |
| Availability gate | `workerAvailable` (`labor.ts:518`) returns false while `injury` (or illness) is active → `operatorQualifiedForOperation`, `assignReport`, `verifyTask`, `setAutonomyPolicy`, `delegateWorkOrder`, `nightAutoVerify` all refuse. |
| Queued work | Work orders stay queued/`paused_operator`; the observation and `activate_work_order` give the recovery path; `delegate_work_order` can reassign to another qualified hand or the owner can act. |
| PPE | `ppeStatus` (`labour-compliance.ts`) feeds `ppeEligible`/`ppeFactor` on the crew observation and the flower-cut gate; machine-adjacent work-order operations carry the PPE/certification rules in `operatorQualifiedForOperation`. |
| Comp | Night injury creates a comp claim priced by `workersCompPremiumCents`. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Foreman can be injured in the Night pass; injury removes availability | source-verified |
| Injured foreman cannot review, supervise or be bound; work stays queued | source-verified |
| PPE/cert gates are enforced at binding, not notices | source-verified |
| Runtime injury draw | not re-probed |

## Gaps

- **FOR-03 (Low):** `rollInjury` is module-private, so the named helper cannot be imported/tested directly.
