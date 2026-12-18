# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Dispatcher guard chain routes to handler | `invokeToolCore` applies argument size/canonical-hash lock, phase gate, undefined-value rejection, prerequisite domains, bankruptcy, closed schema (`validateToolArgs`), then `tool.invoke`; `normalizeToolArgKeys` mirrors snake→camel before invoke (`lat.md/tools.md`, `lat.md/tool-domains.md`) | source-verified |
| Assignment handler is real and mutates state | `manage_workforce.invoke → setWorkerSpecialty → upsertWorkerSeam` returns a replacement `FarmState` committed by the dispatcher (`registry/workforce.ts:213-234`, `workforce.ts:991-1011`) | source-verified |
| Worker daily cycle and pay mutation are real | `updateWorkerDay` mutates `fatigue`/`payAccruedCents` at `registry-livestock.ts:1818-1832`; `settleWorkerPay` draws it into `wagesPayableCents` at `labor-system.ts:963-984` | source-verified |
| Skill feeds milking quality | `workerSkillFactor(state, boundMilker)` passed as `skillFactor` to `milkComponentPricing` (`registry-livestock.ts:1738-1748`) | source-verified |
| Training distinct from specialty | `train_worker` → `trainWorker` (`labour-management.ts:508-535`); `manage_workforce action=specialty` → `setWorkerSpecialty`; separate tools and handlers | source-verified |
| No separate milker wage band | hire role list and `ROLE_WAGE_BAND` contain no `milker`; wage posted from `worker.hourlyWageCents` (`registry-livestock.ts:1813-1816`) | source-verified |
| System factories actually run | `createSchedulerSystem` and `createLaborSystem` registered in `systems.ts:161,193`; `CANONICAL_SYSTEM_ORDER` includes both | source-verified |
| Work-order binding for `milking` is not live | `delegateWorkOrder` exists (`delegation.ts:823-916`) but no tool creates a `milking` order; no scheduler milking effect — MILK-04 | source-verified |
| `TASK_KIND_SPECS.milking` unreachable | `assign_task` validKinds excludes `milking` (`registry/labor.ts:1124-1152`) — MILK-04 | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce action=specialty|hire|certify|status`; `train_worker`; `manage_livestock action=collect` (with `workerId`); `delegate_work_order`/`verify_task` exist but do not bind parlor work.
- **Registration and availability:** as Stage 1; dispatcher admits M/A/E, labor domain; `manage_livestock` behind livestock domain.
- **Handler:** `workforceToolEntries.invoke` (single entry, switch on `action`) → `setWorkerSpecialty`/`attemptCertification`/`hire_worker`'s invoke; `manageLivestock` → `collectProduct`; `laborPayrollToolEntries.invoke` for `pay_payroll`; `laborPerformanceToolEntries.invoke` for coach/warn/policy.
- **Engine mutation:** seam specialty, worker skill/certs/training, worker hours/pay, parlor machine session hours and wear, bulk-tank stamp, milk inventory lot with stamped SCC/components/`netPriceMultiplier`, ledger entries.
- **Scheduler/Night caller:** `createSchedulerSystem` runs `runScheduler` with worker qualification (`operatorQualifiedForOperation`) and posts fuel/wear costs; `createLaborSystem` runs the whole-day fatigue recovery, injury, illness, quit and pay accrual; `runNightDomainPasses` runs ~20 domain passes (`labor-system.ts:520,1174`).
- **Persisted state and invariants:** dispatcher commits only after validation; `invariants-extra.ts`/`invariants-livestock.ts` validate worker seams, herd milk fields; ledger balanced by `assertLedgerBalanced`; no mutation on a rejected `collect` (returns original state, e.g. `registry-livestock.ts:1289-1297, 1505-1530`).
- **Observation/alert:** `buildObservation` readiness and parlour crew; success data from `manage_workforce` includes `workerId`/`specialty`/`minSkill`; rejection codes `SKILL_TOO_LOW`, `SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE`, `OPERATOR_NOT_QUALIFIED`.
- **Ledger/NAV settlement:** cert exam posts `professional_fees`/`cash`; hire posts hiring cost; training posts fee; collect posts `inventory`/`livestock_sales` at catalog value, quality applied at sale (Stage 4/6).
- **Exact symbols:** `invokeToolCore`, `validateToolArgs`, `normalizeToolArgKeys`, `setWorkerSpecialty`, `trainWorker`, `attemptCertification`, `updateWorkerDay`, `workerSkillFactor`, `collectProduct`, `delegateWorkOrder`, `verifyTask`, `createSchedulerSystem`, `createLaborSystem`, `runNightDomainPasses`.
- **Evidence class:** source-verified; runtime dispatcher path not re-probed.

## Section-3 stages covered

Stage 3 (skills/certs/training/no separate band) — present. Stage 5 (task assignment and review/delegation) — **not** on the live milking path (MILK-04). Stage 8 (coaching/autonomy) — handlers live but not consulted by `collect`.

## Assessment

**Pass** for execution of the live loop: the public assignment/training/collect handlers mutate real state through the dispatcher and the scheduler/Night systems run. The advertised *work-order/chore* binding for milking is dead (MILK-04), so the review/withholding chain never sees parlor work; this is ranked Medium because the core specialty is still executed synchronously in `collect`.
