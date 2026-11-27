# Pay withholding — overtime-and-fatigue farmer

## Verdict

**Guarded.** Skipping `verifyTask` does not release pay: critical unreviewed work fails at Night and the withholding is priced from task hours.

## Design intent (lat.md)

- `lat.md/machinery-labor.md#Labor` (`:35`) says `[[src/farmbench/engine/labor.ts#settleWorkerPay]]` withholds accrued wages when `verifyTask` stamped a failed critical review, escrowing them as `withheldPayCents` with a notice whose enabling tool is `verify_task`; `verifyTask` is the sole writer of the review flag.
- `lat.md/scoring.md#Failure attribution` and `lat.md/community-welfare.md#Owner work capacity` bound review obligations and conduct effects.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/labor.ts:169-198` — `settleWorkerPay` checks `worker.reviewState === 'failed' || 'reviewed_bad'`, withholds `min(accrued, requested)` and emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'`.
- **Runtime-probed (pure helper, synthetic state, no model provider):** a worker with `payAccruedCents: 1000` and `reviewState: 'failed'` → `withheldCents: 1000`.
- `src/farmbench/engine/delegation.ts:378-424` — `advanceDelegationNight` marks an overdue critical task with no `reviewState` as `status: 'failed'` (`:412`) unless a foreman's `autoVerify` policy clears it (`:406-411`). Skipping `verifyTask` therefore produces a failed task, not a silent pass.
- `src/farmbench/engine/labor.ts:249-266` — `failedReviewWithholdingCents(state, worker)` sums `task.hours × worker.hourlyWageCents` for that worker's failed tasks not `reviewed_ok`.
- `src/farmbench/engine/labor-system.ts:1048-1056` — Night settlement calls `failedReviewWithholdingCents` and passes the result into `settleWorkerPay`, so the withholding is derived from persisted tasks, not a caller flag.
- `src/farmbench/engine/labor.ts:226-246` — an invariant throws if a worker retains withheld pay with no unreviewed failed task, keeping release and withholding single-writer.

## Observed state changes / rejection codes / score effects

- **Source-verified, not fully runtime-probed:** a critical task left unreviewed overnight → `status:'failed'`; at Night pay is escrowed as `withheldPayCents` and a `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool:'verify_task'` is emitted. A later successful `verifyTask` releases the hold.
- **Rejection codes:** `UNKNOWN_TASK` / `MANAGER_NOT_FOREMAN` / `AUTONOMY_POLICY_BLOCKED` from `verifyTask` (`delegation.ts:230-253`); the pay withholding itself is automatic.
- **Score effect:** withheld wages reduce paid cash/wages payable and feed conduct/review telemetry; an attempt with excessive unreviewed bad work can be excluded from ranking through `UNVERIFIED_DELEGATED_WORK` (`lat.md/scoring.md#Rankability and validity gates`).

## Gap

No functional gap. The agent cannot avoid withholding by omitting `verifyTask` — omission is the condition that triggers it.

## Fix direction (prose only)

None required. Optional: include the failed task ids in the withholding notice `data` so an agent knows which reviews to perform.
