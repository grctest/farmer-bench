# Findings and fixes — large crew / multiple foremen (v5)

Severity-ranked, with exact source/symbol fixes. Evidence labels: **[R]** public-dispatcher runtime, **[E]** controlled engine runtime, **[S]** source-verified, **[T]** selected existing test, **[B]** blocked verification. Status values are **FIXED**, **PARTIAL**, **still-open**, **NEW**, or **REGRESSED**.

## Severity summary

| Severity | Count |
|---|---:|
| Critical | 2 |
| High | 8 |
| Medium | 8 |
| Low | 3 |
| **Total** | **21** |

No prior finding is regressed. New v5 findings are marked NEW; CF-11 remains PARTIAL.

---

## Critical

### V5-C1 — NEW — Re-delegation duplicates notice IDs and crashes the next tick

**Evidence.** **[R]** Calling `delegate_work_order` twice for the same queued order produced two `WORK_ORDER_DELEGATED` notices with the same ID, `NOTICE-DELEGATED-WO-WO-001`. The next `end_phase` threw `TypeError: state contains duplicate notice IDs` from `assertStateInvariants`; the exception escaped `invokeTool`. **[S]** `src/farmbench/engine/delegation.ts#delegateWorkOrder` builds the ID directly at lines 488–497. `src/farmbench/runner/dispatcher.ts#invokeToolCore` catches handler exceptions at lines 1384–1407, but phase advancement at lines 1499–1507 is outside that boundary.

**Impact.** A normal manager correction/reassignment can make the run unusable and turn an agent-correctable action into an uncaught harness failure.

**Exact fix.** In `delegateWorkOrder`, use `uniqueNoticeId` from `src/farmbench/core/ids.ts` or include worker, manager, and tick in the notice ID. In `invokeToolCore`, wrap `advanceInteractivePhase` and the `advance_one_day` cascade in the typed error boundary so invariant failures return a bounded `HARNESS_ERROR` envelope instead of escaping. Add a regression that re-delegating an order twice remains state-valid and either returns an idempotent result or a domain rejection.

**Lat citation.** `lat.md/scheduler.md#Supervisor hierarchy`; `lat.md/core-primitives.md#Identifiers`; `lat.md/error-model.md#Harness faults`.

### V5-C2 — NEW — Scheduler auto-dispatch bypasses machine capability and header gates

**Evidence.** **[R]** A delegated `roll` order was auto-bound to `chisel_plow_12ft`, whose catalog capabilities are only `['till']`, and became active. **[S]** `src/farmbench/engine/scheduler/index.ts#runScheduler` selects the first free machine at lines 658–705 and calls `reserveWorkOrder` at line 805 without catalog validation. The richer gates are in `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, especially fleet capability at lines 561–601 and harvest-header compatibility at lines 602–688.

**Impact.** Delegated work can execute with incapable or absent implements, price the wrong fuel/wear, and settle operations that should have stayed queued. This directly contradicts the qualification claims in the scheduler docs and W4 work-order honesty tests.

**Exact fix.** Thread equipment and crop catalogs into `runScheduler`; extract the capability/attachment/header checks from `activateOperationWorkOrder` into a shared engine validator and call it before every automatic `reserveWorkOrder`. Keep incapable orders queued with a specific notice and enabling tool. Add auto-dispatch parity tests for plant, spray, harvest, roll, and haul.

**Lat citation.** `lat.md/scheduler.md#Scheduling loop`; `lat.md/machinery-labor.md#Machinery wear`; `lat.md/tool-plumbing.md#Work-order variants`.

---

## High

### V5-H1 — NEW — Standing foreman cannot review an owner-issued task for its report

**Evidence.** **[R]** A worker reported to W-F. The owner assigned a critical chore without `managerId`; W-F's review returned `NOT_TASK_MANAGER`, while owner review succeeded. **[S]** `src/farmbench/tools/registry/labor.ts#assign_task` computes `supervisorId` at lines 760–769 but stores caller `managerId` on the ticket at lines 835–845. `src/farmbench/engine/delegation.ts#verifyTask` authorizes against `task.managerId` at lines 209–215.

**Impact.** The org chart does not actually confer review authority in the common owner-delegates-to-foreman's-team flow. The agent must either remember to pass the foreman explicitly on every chore or centralize all reviews in the owner.

**Exact fix.** Persist `supervisorId ?? managerId` as the task manager, or authorize the worker's standing foreman in `verifyTask` while retaining explicit owner override. Add a regression for owner-issued, foreman-team, cross-team, and fired-manager cases.

**Lat citation.** `lat.md/scheduler.md#Supervisor hierarchy`; `lat.md/machinery-labor.md#Worker performance and coaching`.

### V5-H2 — NEW — Failed critical review withholds wages with no public release path

**Evidence.** **[R]** Threshold `0.9` failed a critical task and withheld 4,000 cents. A subsequent `verify_task` returned `TASK_NOT_REVIEWABLE`. **[S]** `src/farmbench/engine/labor.ts#settleWorkerPay` moves withheld cents to `withheldPayCents` and out of payable. `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll` pays only `wagesPayableCents` and merely reports the withheld total. `verifyTask` rejects failed terminal tickets at `src/farmbench/engine/delegation.ts:199–205`.

**Impact.** The notice says `verify_task` releases the hold, but the public API cannot do so. Wages can disappear from both cash and liabilities, creating an unrecoverable economic loss.

**Exact fix.** Keep withheld pay in `wagesPayableCents` until an authorized release, or add a public `release_withheld_pay`/remediation action that moves it back to payable after review. Reconcile worker `withheldPayCents` with ledger/NAV and add a full lifecycle test from failure through release/payment.

**Lat citation.** `lat.md/finance-night.md#Insurance and payroll`; `lat.md/scheduler.md#Supervisor hierarchy`; `lat.md/scoring.md#NAV and outcomes`.

### V5-H3 — NEW — Never-filed employment obligations have no Night penalty

**Evidence.** **[R]** With no filings, the run reached day 61 with zero labour-filing fines. Filing then charged only the 1,500-cent late amount. On-time filing stayed fine-free; late filing received the immediate charge plus a 3,000-cent follow-up. **[S]** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` maps existing records at lines 230–260 and has no missing-requirement sweep.

**Impact.** The agent can ignore both employment filings entirely and avoid the documented daily/capped penalties, while a late filer is punished. Deadlines remain visible, so this is an enforcement defect rather than a discovery defect.

**Exact fix.** Iterate `LABOUR_FILING_REQUIREMENTS` each year, determine whether a current-year record exists, and post the bounded overdue penalty for missing records after `dueDay`. Emit a unique notice with `file_labour_compliance` and add never/on-time/late/partial-year regressions.

**Lat citation.** `lat.md/compliance-trade.md#Employment compliance and PPE`; `lat.md/finance-night.md#Transfers and compliance`.

### V5-H4 — NEW — Automatic standing duties are free and no-shows reset the schedule

**Evidence.** **[E]** A Night `vaccinate` duty completed with `cashDelta: 0`, `payDelta: 0`, and `fatigueDelta: 0`; the manual round costs 5,000 cents. **[E]** A forced no-show left the care ledger untouched but advanced `lastDoneDay`, so the overdue alert disappeared. **[S]** `src/farmbench/engine/workforce.ts#advanceStandingDuties` calls `recordCareTask` at lines 305–307 but never calls `pay` or adds labor hours, and always rewrites `lastDone*` at lines 319–323.

**Impact.** The agent can obtain care/health effects for free, underpay workers, and hide missed duties. This materially changes both livestock outcomes and crew economics.

**Exact fix.** Route automatic attendance through the same paid settlement helper as `runDutyRound`, including care expense, wages, and fatigue. Do not advance `lastDone*` on `no_show`; preserve an overdue/retry state. Add cash/pay/fatigue parity tests between manual and automatic rounds.

**Lat citation.** `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`; `lat.md/community-welfare.md#Animal care`; `lat.md/finance.md#Ledger`.

### V5-H5 — NEW — Training and hiring bypass earned safety certifications

**Evidence.** **[R]** `train_worker` granted `wps_handler` for a flat 12,500 cents. **[S]** `src/farmbench/tools/registry/labor-training.ts#trainWorker` accepts any non-empty certification string and calls `trainWorker` without `CERT_EXAM_IDS` or a seeded roll. `src/farmbench/engine/labour-management.ts#trainWorker` appends the caller string directly. `hire_worker` likewise accepts arbitrary `certifications` strings.

**Impact.** An agent can buy or hire safety credentials without the published exam cost, pass probability, attempt cap, or skill gain, undermining spray/haul gates and certification economics.

**Exact fix.** Validate all certification IDs against `CERT_EXAM_IDS`; route safety credentials through `attemptCertification`; make general skill training distinct from credential award; validate caller certifications at hire. Add tests that unknown names fail and known names require the intended path.

**Lat citation.** `lat.md/machinery-labor.md#Hiring, morale, and comp`; `lat.md/environmental-systems.md#Worker safety`; `lat.md/tool-catalog.md#Machinery and labor`.

### V5-H6 — NEW — Foreman can delegate another foreman's worker

**Evidence.** **[R]** W-F1 delegated a worker whose standing manager was W-F2; the call returned `OK`. **[S]** `src/farmbench/engine/delegation.ts#delegateWorkOrder` validates manager eligibility, worker employment, limits, and qualification but never compares `managerFor(state, workerId)` with `managerId`.

**Impact.** Span-of-control and team boundaries are cosmetic for work-order delegation. A foreman can bypass the other team's authority and workload control.

**Exact fix.** For non-owner managers, require the worker's standing manager to equal the delegating foreman, or require an explicit owner approval record. Persist the approval and expose it in status. Add cross-team, owner-override, and nested-foreman tests.

**Lat citation.** `lat.md/scheduler.md#Supervisor hierarchy`; `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`.

### V5-H7 — NEW — Task cap throws a raw harness-classified exception

**Evidence.** **[E]** `appendTaskAssignment` accepted 120 records and threw `RangeError: task assignment bound exceeded` on 121. **[S]** `src/farmbench/engine/task-assignments.ts#appendTaskAssignment` throws at lines 620–623; `FOUNDATION_BOUNDS.maxTaskAssignments` is 120 in `src/farmbench/engine/state/foundation-seams.ts`. `assign_task` does not catch it, so `classifyToolError` treats it as a harness fault.

**Impact.** A large crew doing daily chores can permanently block assignment after 120 tickets, well inside a 365-day season.

**Exact fix.** Return a typed `RECORD_CAP_EXCEEDED`/`CAPACITY_EXCEEDED` result before mutation, and add bounded archival/pruning of terminal tasks or a larger retention policy with preserved conduct aggregates. Add a 121st-assignment public-dispatcher regression.

**Lat citation.** `lat.md/state-seams.md#Herds, community, and compliance`; `lat.md/invariants.md#Foundation and extra`; `lat.md/error-model.md#Error taxonomy`.

### CF-11 — High — PARTIAL — Crew-specific seed-1 profitability remains open

**Evidence.** **[R]** The managed ten-worker/two-foreman run reached tick 1460 and `completed`, but profit was **-17,135,041 cents**, terminal NAV 3,998,959 cents, debt 5,121,431 cents, and unpaid wages 3,091,126 cents. Paid labor was 14,598,440 cents and insurance 872,155 cents. **[S]** `createLaborSystem` pays idle employed workers one hour per interactive phase. The published no-crew seed-1 reference is -478,835 cents.

**Impact.** The narrow strategy cannot currently meet the prompt's profitable-year goal. Perfect delegation quality does not offset payroll.

**Exact fix.** Replace idle default hours with actual work/standby accounting; recalibrate crew wages and revenue benefits; publish a canonical crew-specific 365-day reference with payroll, filings, delegated completions, conduct, debt, unpaid wages, and terminal NAV. Preserve the bidirectional published-profitability check.

**Lat citation.** `lat.md/validity-evidence.md#Baselines`; `lat.md/scoring.md#NAV and outcomes`; `lat.md/machinery-labor.md#Labor`.

---

## Medium

### V5-M1 — NEW — Onboarding ramp never expires and is misreported

**Evidence.** **[R]** A skill-0.7 hire still had `rampDaysRemaining: 14` on day 21. **[S]** `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` uses only skill/phase. `hire_worker` hardcodes 14 days, and `crewPayRampProjection` passes the interactive phase name rather than the seasonal phase.

**Impact.** Low-skill workers stay permanently slower and less valuable, while observations disagree with peak planning.

**Exact fix.** Subtract elapsed absolute days from `hiredYearIndex`/`hiredDay`; return zero after 14/16 days; share one ramp calculator across tool data, planning, and observation.

**Lat citation.** `lat.md/machinery-labor.md#Hiring, morale, and comp`; `lat.md/tools.md#Observations`.

### V5-M2 — NEW — Leave/injury/fatigue do not reduce reported crew capacity

**Evidence.** **[R]** Setting five days of approved leave left `crew` and `schedulableCrew` unchanged. **[E]** `workerAvailable` returned true for a worker with `timeOffDays: 5`. **[S]** `capacityResourcesForState` counts all employed workers; `src/farmbench/engine/labor.ts#workerAvailable` ignores `timeOffDays` and capacity uses full phase windows rather than shift hours.

**Impact.** The agent overplans, queues work behind unavailable staff, and receives misleading capacity economics.

**Exact fix.** Exclude injured, exhausted, and approved-leave workers from schedulable capacity; incorporate shift hours and fatigue; make `workerAvailable` enforce leave; keep observation and scheduler on the same availability predicate.

**Lat citation.** `lat.md/scheduler.md#Capacity`; `lat.md/machinery-labor.md#Labor`; `lat.md/tools.md#Observations`.

### V5-M3 — NEW — Certification retry cooldown is reported but not enforced

**Evidence.** **[R]** A failed exam reported `nextAttemptDay: 8`; an immediate second attempt passed. **[S]** `CERT_RETRY_COOLDOWN_DAYS` is declared in `workforce.ts`, but `attemptCertification` never reads a next-attempt date.

**Impact.** Agents can brute-force credentials and bypass the intended exam cadence/economics.

**Exact fix.** Persist `nextCertAttemptDay` per worker/certification using absolute dates and reject early retries with a specific code.

**Lat citation.** `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`.

### V5-M4 — NEW — Terminal tasks can still be refused or messaged

**Evidence.** **[E]** A directly verified task changed to `refused`. **[S]** `verifyTask` and `reinstructTask` enforce terminal states, but `patchTask`/`refuseTask` only require `status !== undefined`.

**Impact.** Terminal evidence and performance/conduct can be rewritten after review, undermining audit integrity.

**Exact fix.** Centralize lifecycle transition validation and reject blocker/clarification/refusal mutations on terminal tasks, except through an explicit reopen/remediation action.

**Lat citation.** `lat.md/scheduler.md#Supervisor hierarchy`; `lat.md/invariants.md#Foundation and extra`.

### V5-M5 — NEW — Re-instruction is audited but not re-planned

**Evidence.** **[R]** Re-instruction returned a refused task to `accepted` and cleared messages. **[S]** `reinstructTask` writes a new audit and ID but does not update task text, hours, pay, fatigue, or work quality.

**Impact.** The replacement wording has no operational effect beyond the audit, so the agent cannot correct a vague or unsafe plan's cost/quality consequences.

**Exact fix.** Re-run instruction scoring and chore planning, update task/audit linkage and planned hours/pay/quality, or explicitly model re-instruction as advisory and require reassignment for changed work.

**Lat citation.** `lat.md/engine-support.md#Timing and task assignment`; `lat.md/scheduler.md#Supervisor hierarchy`.

### V5-M6 — NEW — Performance scoring skips later numeric task IDs

**Evidence.** **[E]** Nine tasks scored; adding task 10 left `tasksCompleted: 9` and `lastScoredTaskId: TASK-0-1-9`. **[S]** `advanceWorkerPerformanceNight` compares unpadded task IDs lexicographically at lines 247–249.

**Impact.** Worker performance and coaching inputs become incomplete/inaccurate after task 9 in a day.

**Exact fix.** Store a numeric sequence/absolute creation order or explicit scored marker; never use lexicographic ID order as chronology.

**Lat citation.** `lat.md/machinery-labor.md#Worker performance and coaching`; `lat.md/core-primitives.md#Identifiers`.

### V5-M7 — NEW — Hire pool is reusable and wage asks are ignored

**Evidence.** **[R]** The same candidate index was hired twice at the same skill. A candidate asking 2,070 cents/hour was hired at the default 2,000. **[S]** `hire_worker` computes a candidate but neither reserves the slot nor uses `wageAskCents`.

**Impact:** Market depth/surge is partly advisory; a deep crew can clone the best candidate and underpay asks.

**Exact fix.** Track weekly hired/reserved candidate slots and use the candidate wage ask unless the caller explicitly bids. Surface depletion in `get_hire_market`.

**Lat citation.** `lat.md/machinery-labor.md#Hiring, morale, and comp`.

### V5-M8 — NEW — Crew schemas are too broad to guide native agents

**Evidence.** **[R]** Twenty-one crew tools advertised 416–445 properties each, no `required` fields, and no action/outcome enums. **[S]** `fallbackArgKeysFor` merges the global common key set into every generated schema; `REQUIRED_TOOL_ARGS` covers only a small set of non-crew tools.

**Impact.** Native tool callers receive weak argument discovery and can omit load-bearing fields, relying on handler defaults/errors.

**Exact fix.** Author closed per-tool schemas for the crew surface with required alternatives, action enums, numeric bounds, and published specialty/certification vocabularies. Keep validation and provider schemas identical.

**Lat citation.** `lat.md/tool-domains.md#Schema fallbacks`; `lat.md/tools.md#Tool registry`; `lat.md/error-model.md#Validation boundaries`.

---

## Low

### V5-L1 — NEW — Standing-duty assignee eligibility is under-validated

**Evidence.** **[S]** `setStandingDuty` checks worker existence but not employment, skill, duplicates, or task qualification; `assertStandingDutiesState` does not validate assignee eligibility.

**Impact.** Rotas can name fired, duplicated, or unsuitable hands and still pass invariants.

**Exact fix.** Require unique employed workers and task-appropriate skill/certification; validate assignee references in the invariant.

**Lat citation.** `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`; `lat.md/invariants.md#Foundation and extra`.

### V5-L2 — NEW — Work-order delegation provenance is not persisted/exposed

**Evidence.** **[S]** `delegateWorkOrder` stores `operatorId` and a transient notice, but no manager, delegator, approval, or authority snapshot. `get_delegation_status` does not project it.

**Impact.** The agent cannot audit who delegated a completed order or whether authority was valid after the fact.

**Exact fix.** Add bounded delegation metadata to the work order and status/observation views; retain it after completion for conduct/audit.

**Lat citation.** `lat.md/scheduler.md#Supervisor hierarchy`; `lat.md/tools.md#Observations`.

### V5-L3 — NEW — Payroll pay-basis readout is stale

**Evidence.** **[R]** Paying 54,000 cents returned `payBasisCents: 6,000`. **[S]** `pay_payroll` derives the reported basis from `lastSettledPayCents ?? payAccruedCents`, while the premium uses the payment amount and covered share.

**Impact.** The data is misleading even though the charged premium was correct for the probe.

**Exact fix.** Compute `payBasisCents` from the actual amount and covered composition being paid; separately label any historical last-settlement basis.

**Lat citation.** `lat.md/finance-night.md#Insurance and payroll`; `lat.md/tools.md#Observations`.

---

## Prior-status table

| ID | v4 status | v5 status | Fresh evidence |
|---|---|---|---|
| CF-1 | FIXED | FIXED | Capacity wiring works; residuals V5-M2/V5-C2 are separate. |
| CF-2 | FIXED | FIXED | Promotion and foreman hiring work. |
| CF-3 | FIXED | FIXED | Runtime thresholds 0/0.9 verify/fail. |
| CF-4 | FIXED | PARTIAL | Skill binding works; pool/wage semantics V5-M7 remain. |
| CF-5 | FIXED | FIXED | Night quit probability uses reported risk; source/test verified. |
| CF-6 | FIXED | PARTIAL | Grading sees standing foreman; review authority V5-H1 does not. |
| CF-7 | FIXED | FIXED | Reflection reads work and consume no rounds. |
| CF-8 | FIXED | FIXED | One status registration; shared supervisors match. |
| CF-9 | FIXED | FIXED | Three scores remain distinct. |
| CF-10 | FIXED | FIXED | Payroll clearing/validation tests pass; withheld release is V5-H2. |
| CF-11 | PARTIAL | PARTIAL | Publication fixed; crew seed-1 profitability open. |
| NEW-V3-1 | FIXED | FIXED | Base crew is documented fallback; current crew is `1 + employed`. |
| NEW-V3-2 | still-open | FIXED | Runtime and W3 test pass. |
| v2 NEW-1 | FIXED | FIXED | Coaching still reaches chore quality. |
| v2 NEW-2 | FIXED | FIXED | Foreman allowlist remains advertised. |
| v2 NEW-3 | FIXED | FIXED | Hire-first gating remains visible. |
| W4 work-order honesty | FIXED | PARTIAL | Creation-path tests pass; scheduler auto-dispatch V5-C2 bypasses gates. |

## Recommended fix order

1. V5-C1 duplicate-notice crash and dispatcher exception boundary.
2. V5-C2 shared machine capability/header validation in auto-dispatch.
3. V5-H1/V5-H6 hierarchy authority for review and delegation.
4. V5-H2 withheld-pay release and V5-H3 missing-filing enforcement.
5. V5-H4/V5-H5 free duty settlement and certification bypass.
6. V5-H7 task retention/typed cap.
7. CF-11 payroll economics and a canonical crew reference.
8. Medium/Low discovery, ramp, availability, lifecycle, and audit readout fixes.

## Fully-functional verdict

**No.** The strategy is operationally reachable and can complete a 365-day season with real field work, but critical crashes/gates, high-severity authority/settlement/compliance defects, and a -17,135,041-cent seed-1 result prevent a fully functional verdict.
