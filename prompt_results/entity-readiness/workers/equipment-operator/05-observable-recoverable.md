# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| Readiness discloses operator state | role, skill, fatigue, morale, certifications, certAttempts, nextAttemptDay, spendLimit, specialty, hourlyWageCents, noShowProb, hoursUsedToday, shiftHours, cdlExemptMiles, qualifiedOperations, blockedHauls — `observe-views.ts:4691-4758` | source-verified |
| Performance and retention observable | `workerPerformanceReport` (score/tier/moraleBand/resignationRisk/tasks/coaching/warning/rework/incident/reliability) — `worker-performance.ts:368-402`; `get_worker_performance` tool — `labor-performance.ts:109-150` | source-verified |
| Hire market observable | `get_hire_market` pool size, candidates (skill/reliability/wageAsk), isPeak, weekIndex — `labor.ts:883-940` | source-verified |
| Specific non-destructive rejection codes | `OPERATOR_EXHAUSTED`, `DAILY_HOURS_EXCEEDED`, `SPECIALTY_REQUIRED`, `INSUFFICIENT_SKILL`, `REGULATORY_BLOCK`, `PPE_REQUIRED`, `CERT_RETRY_COOLDOWN`, `CERT_EXAM_FAILED`, `CRITICAL_TASK_REVIEW_FAILED` — all return unchanged or explicitly-advanced state with `enablingTool` (`registry-work-order-activation.ts:323-531`, `workforce.ts:1032-1144`, `labor.ts`) | source-verified |
| Exhaustion / injury recovery path | `rest_worker` books `timeOffDays`, Night sheds 12 fatigue/night — `labor.ts:817-862`, `labor.ts:371`; `delegate_work_order` reassigns — `delegation.ts:823-916`; `resume_work_order` rebinds with gate revalidation | source-verified |
| No-show / pause recovery | `WORK_ORDER_PAUSED` names `delegate_work_order` + `resume_work_order` — `scheduler/index.ts:929-935`; reassignment notice `WORK_ORDER_REASSIGNED` (`lat.md/scheduler.md:88`) | source-verified |
| Failed review recovery | withheld pay released solely by `verifyTask` — `settleWorkerPay` (`labor.ts:399-441`), `assertWithholdingReconciled` (`delegation.ts:448`); `get_worker_performance` lists `failedReviewTaskIds` + `enablingTool: verify_task` | source-verified |
| Cold / calibrate / PPE next tools | `COLD_START_REFUSED → refuel`, `DUE_SERVICE → schedule_maintenance`, `PPE_REQUIRED → buy_ppe`, `calibrate_equipment` notices — `scheduler/machine-capability.ts:246-305`, `registry-work-order-activation.ts:494-531`, `observe-alerts.ts:1669-1674` | source-verified |
| **Caveat — observation overstates spray qualification** | `qualifiedOperations` uses the scheduler predicate (certs sufficient) while activation requires the explicit specialty — `observe-views.ts:4744-4746` vs `registry-work-order-activation.ts:438-456` | source-verified |
| **Gap — no pre-assignment injury-risk readout** | `rollInjury` is private (`labor-system.ts:245`); readiness/performance expose fatigue but no injury probability (only loader gate has `injuryRiskPct`, `labor.ts:698-756`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_observation`/`get_worker_performance`/`get_hire_market` (reads), `rest_worker`, `delegate_work_order`, `verify_task`, `train_worker`, `manage_workforce certify`, `refuel`, `buy_ppe`, `calibrate_equipment`.
- **Registration / availability:** reads are phase `'*'`; recovery tools are `M/A/E` and gated by an employed hand.
- **Handler:** readiness builders derive from state; refusals return `code` + `data.enablingTool` without mutating (except deliberate exam fee/cooldown).
- **Engine mutation:** `rest_worker` writes `timeOffDays`; `delegateWorkOrder` writes `operatorId`; `verifyTask` stamps review state and releases withheld pay; `attemptCertification` intentionally commits fee/cooldown even on failure (isolated in batch).
- **Scheduler / Night caller:** Night fatigue recovery, injury/illness countdown, quit roll, `WORK_ORDER_PAUSED` notices.
- **Persisted state / invariants:** `workerSeams` counters and review flags bounded by `invariants-foundation.ts`/`invariants-extra.ts`.
- **Observation / alert:** as matrix; notice enabling tools are normalized through `noticeEnablingTool` (`lat.md/tools.md:51`).
- **Ledger / NAV settlement:** withheld wages remain payable; no recovery path posts duplicate cash.
- **Exact source symbols:** `buildObservation`, `workerReadiness` builder in `observe-views.ts`, `get_worker_performance`, `rest_worker`, `delegateWorkOrder`, `verifyTask`, `settleWorkerPay`, `noticeEnablingTool`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Pass.** State, prerequisites and next enabling tools are disclosed; rejections are specific and non-destructive, and rest/reassign/resume/verify/certify recovery paths exist in source. Two observability drifts remain: OPE-F1's qualification overstatement (High, shared with stages 2–3) and OPE-F4's missing injury-risk readout (Medium).
