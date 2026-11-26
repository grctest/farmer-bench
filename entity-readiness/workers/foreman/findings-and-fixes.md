# Findings and fixes — foreman

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/doc/helper drift). All findings are **source-verified**; none rest on a runtime probe. Counts: C 0 / H 3 / M 5 / L 1.

---

## FW-01 — High — Eight of nine allowlisted foreman chores have no domain engine effect

**Finding.** `assign_task` (`tools/registry/labor.ts:728-1048`) validates the kind, worker, supervisor and `foremanCanAssign` allowlist (`:739-807`), calls `planChore` (`:821-853`), appends an instruction audit and a `taskAssignments` ticket (`:858-944`), and updates the worker's fatigue/pay/morale (`:960-970`). The **only** branch that reaches a production engine is `records_filing` with a certification target, which calls `recordCertificationPractice` (`:1005-1026`). `night_check`/`lambing_watch` call `resolveOwnerExposure` (`:945-959`) — an owner-side seam, not a livestock effect of the chore. An exhaustive `src/` scan finds no consumer of `water_round`, `water_rounds`, `feeding_assist`, `forage_cut_check`, `parts_run`, `ditch_mowing`, `fence_patrol` or `lane_culvert_check` outside the handler's own validKinds list (`:746-761`). The advertised "water rounds reach land-water, feeding/forage reach livestock, parts/ditch reach machinery/facility" (`lat.md/machinery-labor.md:21`, prompt §3.9) is not implemented. The foreman is paid for these chores and only task-score/fatigue/pay state changes; no physical output is produced.

**Fix.** In `tools/registry/labor.ts:999-1026`, add a kind→effect dispatcher that mutates real engine seams from the persisted `targetId` and current state: `water_round`/`water_rounds` → `engine/water-operations.ts`/`land-water` watering stamp; `feeding_assist`/`forage_cut_check` → `engine/care.ts#recordCareTask` and livestock feed reserve; `parts_run`/`ditch_mowing`/`lane_culvert_check`/`fence_patrol` → `engine/infrastructure-assets.ts`/`engine/upkeep.ts` condition or a completed work-order effect. Reject a missing/invalid target with a specific `VALIDATION_ERROR` instead of silently ticketing. Keep the task ticket for fatigue/pay/grading.

- Positive regression: assign `water_round` to a foreman on a field → land-water state shows a fresh watering; `feeding_assist` updates the herd care ledger; `records_filing` still files the certification practice row.
- Negative regression: a chore without a valid target returns `VALIDATION_ERROR` and leaves all domain state unchanged; a foreman-assigned `spray_guard`/`harvest_support` under a foreman manager still returns `FOREMAN_NOT_AUTHORISED`.

## FW-02 — High — `verify_task` has no autonomy-policy gate; review power is granted by role, not by `set_autonomy_policy`

**Finding.** `setAutonomyPolicy` (`engine/worker-performance.ts:191-229`) is the only writer of `reviewThreshold`/`autoVerify` on the worker seam, and `advanceDelegationNight` consults them for Night auto-verification (`engine/delegation.ts:258-281`). But manual review in `verifyTask` checks only `canSupervise(reviewerId)` plus task-manager ownership (`delegation.ts:211-220`), and `canSupervise` accepts any employed worker with `role === 'foreman'` (`:51-59`). The `verify_task` tool defaults `reviewerId` to `ORG_OWNER_ID` (`tools/registry/delegation.ts:67-76`), and the owner may review every task (`:214-219`). Consequently a foreman can review without any policy and the default owner path bypasses the policy entirely. The prompt's premise that "without a policy `verify_task` returns `FOREMAN_NOT_AUTHORISED`" is false in current source; that code is emitted only by `delegateWorkOrder` (`delegation.ts:476`), `setAutonomyPolicy` (`worker-performance.ts:207`) and the allowlisted-chore handler (`tools/registry/labor.ts:804`). This also disproves "`set_autonomy_policy` is the sole grant of review power" (prompt §3.8).

**Fix.** In `verifyTask` (`engine/delegation.ts:191-234`), require a foreman reviewer's seam to carry an explicit grant written by `setAutonomyPolicy` (e.g. `reviewThreshold !== undefined` or a new `canReview` flag) before accepting the review; return `FOREMAN_NOT_AUTHORISED` otherwise. In the tool (`tools/registry/delegation.ts:67-76`), stop defaulting to the owner for a review of a foreman-managed task, and attach `enablingTool:'set_autonomy_policy'`. Add `reviewThreshold`/`autoVerify` to `get_worker_performance` data (`tools/registry/labor-performance.ts:129-142`). Keep the owner as an explicit, always-valid reviewer if product intent permits.

- Positive regression: after `set_autonomy_policy({reviewThreshold:0.5,autoVerify:true})`, a foreman's `verify_task outcome=ok` sets `reviewed_ok` and clears the critical backlog; an `outcome=bad` withholds pay but remains recoverable via re-verification.
- Negative regression: before any policy, `verify_task` naming a foreman reviewer returns `FOREMAN_NOT_AUTHORISED` with `enablingTool:'set_autonomy_policy'`; an ordinary hand returns `MANAGER_NOT_FOREMAN`; a no-reviewer call on a foreman-managed task does not silently resolve as owner.

## FW-03 — High — `hire_worker` grants sprayer/WPS/CDL credentials for free, bypassing the seeded exam

**Finding.** `attemptCertification` charges `CERT_EXAM_COST_CENTS = 6_000` and rolls `bernoulli` on the `labour.cert` stream, granting skill + a certificate only on a pass (`engine/workforce.ts:529-639`). `hire_worker` instead accepts a caller-supplied `certifications`/`certs` array, validates only that each string is in `CERT_EXAM_IDS` (`tools/registry/labor.ts:202-222`), and copies it straight into `WorkerState.certifications` (`:324-337`). `CERT_EXAM_IDS` includes `sprayer_applicator`, `wps_handler`, `cdl` and `equipment_training` (`workforce.ts:642-647`). A caller can therefore create a spray-qualified operator for the $50 hire cost with no exam fee and no 70% pass gate. This does **not** bypass `FOREMAN_BLOCKED_OPERATIONS` (that check is role-based and unconditional at `delegation.ts:475-477`), but it does bypass the certification economy and makes `operatorQualifiedForOperation`'s spray gate (`scheduler/index.ts:286-292`) purchasable at hire.

**Fix.** In `hire_worker` (`tools/registry/labor.ts:202-222`), remove caller-supplied credentials from the accepted argument surface (including the generated fallback row in `tools/input-schema-fallbacks.json`), or require an earned exam record on a candidate seam before accepting any credential. At minimum reject the four exam credentials with `VALIDATION_ERROR {field:'certifications', enablingTool:'manage_workforce'}`. Route all credentials through `manage_workforce action=certify` → `attemptCertification`.

- Positive regression: a hand hired without credentials who passes the paid seeded exam gains `sprayer_applicator` + 0.1 skill and a 6,000¢ professional-fees posting; `operatorQualifiedForOperation` then permits a spray order.
- Negative regression: `hire_worker({..., certifications:['sprayer_applicator','wps_handler']})` returns `VALIDATION_ERROR`; no spray-qualified worker exists without a charged, passed exam.

## FW-04 — Medium — Allowlist/blocklist are handler-only; scheduler can bind a foreman to spray/harvest

**Finding.** `FOREMAN_TASK_ALLOWLIST`/`foremanCanAssign` are live only in `assign_task` (`tools/registry/labor.ts:801-807`) and `FOREMAN_BLOCKED_OPERATIONS`/`foremanCanAssignOrder` only in `delegateWorkOrder` (`engine/delegation.ts:303-309,475-477`). `operatorQualifiedForOperation` (`scheduler/index.ts:239-307`), which gates booking, auto-dispatch and resume at `:516,759,1044,1135,1293`, checks rest, skill, specialty, spend authority and spray certifications, but never role or blocklist. An owner (the default `managerId`) can therefore bind a certified foreman directly to a spray or harvest work order through the normal scheduler path, bypassing the "foreman may not hand off spray/harvest" rule at the scheduler layer (prompt §3.2).

**Fix.** In `operatorQualifiedForOperation` (`engine/scheduler/index.ts:239-307`), add: when the operator's `role === 'foreman'` and `FOREMAN_BLOCKED_OPERATIONS.includes(operation)`, return `false` (new specific rejection reason `FOREMAN_NOT_AUTHORISED` at binding/activation). Reuse the single `foremanCanAssignOrder` predicate from `engine/delegation.ts` so handler and scheduler cannot drift. Publish the blocked set in observation (FW-05).

- Positive regression: a qualified non-foreman hand can be activated on a spray order; a foreman can be activated on `water_round`-equivalent/allowed operations.
- Negative regression: an owner-named activation of a foreman with sprayer/WPS certs on `spray` or `harvest` returns a specific blocklist code and the order stays queued.

## FW-05 — Medium — Observation omits span usage, allowlist/blocklist, autonomy policy, and per-chore skill floors

**Finding.** `CrewReadinessObservation` (`engine/observe.ts:733-752`; built at `observe-views.ts:1917-1935`) publishes `role`, `skill`, `fatigue`, `certifications`, `managerId`, `morale`, `performance`, `spendLimitCents` and `qualifiedOperations`, but no direct-report count or span limit. `Observation` (`observe.ts:1515-1537,1829-1845`) publishes a `reviewBacklog` with ids but no `reviewThreshold`, `autoVerify`, `taskReviewScore`, `FOREMAN_TASK_ALLOWLIST` or `FOREMAN_BLOCKED_OPERATIONS`. `get_worker_performance` (`tools/registry/labor-performance.ts:118-142`) returns scores and failed-review ids but not the policy it is supposed to govern. `get_org_chart` reports direct reports via a separate read tool (`tools/registry/delegation.ts:88-101`), and the `get_org_chart` description merely states the allowlist rule (`:95`). An agent cannot see before acting why spray/harvest cannot be delegated, what review floor must be cleared, or whether its foreman's span is full — material hidden state (prompt §3.9/§3.11). Per-chore `minSkill` from `TASK_KIND_SPECS` (`task-assignments.ts:40-127`) is likewise visible only on an `INSUFFICIENT_SKILL` rejection (`:709-718`).

**Fix.** Extend `CrewReadinessObservation` with `directReports`, `spanUsed`, `spanLimit` (from `delegation.ts:73-89`) and `reviewThreshold`/`autoVerify`/`taskReviewScore`; add `foremanAllowlist`/`foremanBlockedOperations` and a `TASK_KIND_SPECS`-derived minSkill map to `Observation`; add an alert when a queued spray/harvest order has only foreman supervisor candidates. Mirror the policy fields in `get_worker_performance`.

- Positive regression: with a foreman at five reports and an unreviewed critical chore, observation shows `spanUsed:5`, `spanLimit:5`, the blocked operations list, the policy floor, and a review-backlog alert naming `verify_task`.
- Negative regression: a farm with no foreman publishes neutral/empty policy and span fields; a queued spray order with a foreman-only supervisor surfaces a gate alert before any rejected call.

## FW-06 — Medium — Span assignment and review do not consider the foreman's fatigue or injury

**Finding.** `assignReport` (`engine/delegation.ts:161-188`) checks worker existence, non-owner report, supervisor role and span capacity (`:169-180`) but never reads the manager's `fatigue` or `injury`. `canSupervise` (`:51-59`) likewise accepts any employed foreman regardless of `workerAvailable` (`engine/labor.ts:191-198`). A foreman at fatigue ≥ 90 or with an active injury can silently take a sixth report and can still review tasks via `verifyTask` (`:211-220`). Prompt §3.4 requires that a high-fatigue foreman cannot silently take more direct reports.

**Fix.** In `canSupervise` or `assignReport` (`engine/delegation.ts:51-59,161-188`), require `workerAvailable(manager, manager.shiftHours)` for a foreman manager and return a specific `MANAGER_EXHAUSTED` code with `enablingTool:'set_worker_schedule'` (the actual worker rest lever, `tools/registry/labor.ts:595-649`). Apply the same check to the `verifyTask` reviewer path.

- Positive regression: a rested foreman below 90 fatigue accepts reports and reviews tasks; the owner path is unaffected.
- Negative regression: a foreman at fatigue 90 or with an injury returns `MANAGER_EXHAUSTED` on `assign_report` and cannot review; the sixth report is not persisted.

## FW-07 — Medium — Hired-worker fatigue has no automatic nightly recovery; advertised `rest_until_fit` hint does not serve workers

**Finding.** `updateWorkerDay` only increases fatigue by `max(0, hoursWorked - 8) * 5` and never decreases it (`engine/labor.ts:82-102`). At Night, `createLaborSystem` calls it with `hoursWorked = 0` (`labor-system.ts:734-740`), which leaves fatigue unchanged. The only decrement anywhere is the `timeOffDays` branch (`labor-system.ts:713-725`, −12/night), and `timeOffDays` is set only through `set_worker_schedule` (`tools/registry/labor.ts:595-649`) — a tool described as schedule/escalation-contact management, not fatigue recovery. `runNightDomainPasses` (`labor-system.ts:583-614`) performs no fatigue recovery. Separately, `delegate_work_order` tells an exhausted operator to use `rest_until_fit` (`delegation.ts:287-289`), but that tool is gated on owner injury and only advances the owner's recovery (`tools/registry/labor.ts:489-512`). Prompt §3.4's "nightly recovery through `runNightDomainPasses`" is not shipped.

**Fix.** Add a published nightly recovery constant and apply it in the Night worker loop (`labor-system.ts:734-740`) when `hoursWorked === 0` and no injury is active (e.g. `fatigue = Math.max(0, updated.fatigue - FATIGUE_RECOVERY_PER_NIGHT)`), or change `rest_until_fit` to accept a `workerId` and set `timeOffDays`, then point the `OPERATOR_EXHAUSTED` hint (`delegation.ts:287-289`) at that lever. Keep fatigue clamped to [0,100].

- Positive regression: after two idle nights an exhausted foreman drops below 90 and `delegate_work_order`/`assign_task` accept work again.
- Negative regression: a hand working >8 h per call still accrues fatigue and becomes unavailable without a rest action; fatigue never goes negative.

## FW-08 — Medium — Unpaid foreman wages are excluded from NAV liabilities

**Finding.** `settleWorkerPay` accumulates earnings into `state.labour.wagesPayableCents` (`labor.ts:125-167`; `labor-system.ts:861-869`) and `pay_payroll` debits `labor`/credits `cash` when the bill is paid (`tools/registry/labor-payroll.ts:89-124`). NAV liabilities, however, are computed by `outstandingObligationsCents` (`engine/scoring.ts:1015-1028`) from scheduled obligations, `accounts_payable`, `taxes_payable`, mortgages and lease rent — `labour.wagesPayableCents` is absent. An unpaid wage bill therefore does not reduce NAV, while paying it reduces cash and thus NAV. Late fines post to `fines`/`cash` (`finance/payroll-night.ts:109-131`), so the path is not a free lunch, but the settlement is asymmetric and terminal NAV understates payroll obligations (prompt §3.12).

**Fix.** Add `state.labour?.wagesPayableCents ?? 0` to `outstandingObligationsCents` (`engine/scoring.ts:1015-1028`) and include it in `computeDetailedNav`'s liability bucket. Regenerate the reference baseline and golden shards through the sanctioned scripts (outside this audit) because NAV changes for any run with unpaid wages.

- Positive regression: an unpaid 10,000¢ wage bill lowers holding NAV by 10,000¢; paying it moves the same amount from cash into zero liability, leaving NAV unchanged apart from any late fine.
- Negative regression: forced-liquidation and holding bases both include the wage liability; `assertNavBreakdownReconciles` still passes on a farm with a foreman and a partially paid bill.

## FW-09 — Low — `WorkerState.reviewState` is never written; its failed-pay branch is dead

**Finding.** `WorkerState` declares `reviewState?: 'unreviewed'|'reviewed_ok'|'reviewed_bad'|'failed'` (`engine/labor.ts:44-49`) and `settleWorkerPay` withholds full accrued pay when `worker.reviewState === 'failed' || 'reviewed_bad'` (`:130-132`). A full source scan finds no writer of that worker-level field; review state lives on `TaskAssignmentState` (`foundation-seams.ts:378`) and is set by `verifyTask` (`delegation.ts:221-233`) and `advanceDelegationNight` (`:271-280`). Actual failed-review withholding goes through `failedReviewWithholdingCents` → `failedCriticalPayCents` (`labor.ts:169-188`; `labor-system.ts:861-868`), so the worker-level branch is unreachable. This is localized drift, not a core-loop defect.

**Fix.** Either remove `reviewState` from `WorkerState` and delete the dead branch in `settleWorkerPay` (`engine/labor.ts:44-49,130-132`), or have `verifyTask`/`advanceDelegationNight` stamp the worker seam so a single authority owns withholding. Add a comment/invariant tying the field to its writer if it is retained.

- Positive regression: a `reviewed_bad` task withholds exactly its `hours × hourlyWageCents` through the task-derived path, with one withholding authority and one `CRITICAL_TASK_REVIEW_FAILED` notice.
- Negative regression: no code path writes a worker-level `reviewState` that no consumer reads.
