# Findings and fixes — night labour, delegation and finance close

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding was reached: the fixed pass order and the task-level fail-closed flip are genuinely live; the defects are in what the fail-closed decision *does* and what the agent can *see*.

---

## F1 — High: fail-closed review cannot change payroll or NAV

**File/symbol:** `src/farmbench/engine/labor.ts#settleWorkerPay:91-99` — signature `(worker: WorkerState)` reads only `worker.payAccruedCents`; no `reviewState`, task status, performance seam or failed-review count is consulted.

**Live-caller chain:** `src/farmbench/engine/tick.ts#runTick:72-98` → `src/farmbench/engine/systems.ts#createStandardSystems:145-200` (labor at index 9, finance at 13) → `src/farmbench/engine/labor-system.ts#createLaborSystem:563-969` → `runNightDomainPasses:537-559` (`advanceDelegationNight:543`, `advanceWorkerPerformanceNight:545`) → `settleWorkerPay:771`. `advanceDelegationNight` marks a critical unreviewed task `failed` (`delegation.ts:265-275`) but nothing carries that result into the payroll call at `:771` or `createFinanceSystem:75-127`.

**`--seed 1` probe:** P2 — same seed, same hire `W-1`, same task `TASK-0-1-1`, observed morning day 3. Unreviewed: task `failed`, `performanceScore 0.68`, `delegationQuality 0.3`. Reviewed: task `verified`/`reviewed_ok`, `0.88`, `1`. `differences.navEqual:true`, `wagesEqual:true` (`wagesPayableCents 18000` both), `cashEqual:true` (`9936222` both), only performance/quality/hash differ. P4 reproduces at tick 624 (`navCents 4001117`, `wagesPayableCents 942000` identical in both branches).

**Impact:** `lat.md/scheduler.md#Supervisor hierarchy` promises critical unreviewed work "fails closed," but the hired hand is paid in full and NAV is unchanged. Under prompt §3 ("an advisory-only record … is a finding"), review is advisory: an agent can ignore `verify_task` with zero financial consequence.

**Fix:** (1) extend `settleWorkerPay` to `(worker, failedCriticalPayCents = 0)` and withhold/escrow that share; (2) pass the sum of pay accrued by tasks `advanceDelegationNight` just marked `failed` from `createLaborSystem:771`; (3) post a bounded `REVIEW_FAILURE_LIABILITY` line in `createFinanceSystem` and add a `--seed 1` regression test asserting wages/cash/NAV differ by review state.

---

## F2 — High: the fail-closed decision is invisible after the Night tick

**File/symbol:** `src/farmbench/engine/delegation.ts#advanceDelegationNight:265-275` sets `status:'failed'` with no notice; `src/farmbench/engine/observe.ts#buildObservation:1511-1516` filters the review backlog to `status === 'accepted'`.

**Live-caller chain:** `createLaborSystem:543` → `advanceDelegationNight:232-278` (no `notices` write) → next `get_observation` → `buildObservation:895` → `reviewBacklogAlert:1665-1676` and `reviewBacklogView:2044-2051`. The only read paths that still show the task are `src/farmbench/tools/registry/delegation.ts#get_task_queue:103-129` and `#get_delegation_status:294-339`, which expose `status:'failed'` but no reason, due day or pay impact.

**`--seed 1` probe:** P7 — pre-Night `reviewBacklog {criticalUnreviewed:1, taskIds:["TASK-0-1-1"]}` and `reviewBacklogAlert:true`; post-fail `reviewBacklog:null`, `reviewBacklogAlert:false`, `alertsMentioningTask:[]`, `failureNoticeCodes:["TASK_VAGUE"]` (the *assignment* notice). P2/P4 likewise show no `TASK_FAILED`/`REVIEW_FAILED` notice code.

**Impact:** prompt §4 asks whether unreviewed critical items surface so the agent can see why settlement was blocked. The pre-Night warning exists, but the fail event vanishes from the standard observation and notices, so an agent that does not proactively query a specific tool never learns that review failed — and cannot explain the performance-score change it does see.

**Fix:** emit `CRITICAL_TASK_REVIEW_FAILED` at `delegation.ts:265-275` with `taskId`, `workerId`, `kind`, withheld cents and `enablingTool:'verify_task'`; change `observe.ts:1511-1516` to keep failed critical tasks in a persistent `reviewFailures` view/alert; include the failure in the night-close report (F4).

---

## F3 — Medium: wages payable never reaches the payable wall or cash-flow view

**File/symbol:** `src/farmbench/engine/labor-system.ts#createLaborSystem:856-877` sets `payrollDueDay = clock.day` (the accrual day, day 1) instead of the deadline; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:72-75` drops any item with `ordinal < start`.

**Live-caller chain:** `createLaborSystem:861` → `state.labour.payrollDueDay` → `upcomingObligationItems` called from `src/farmbench/engine/observe.ts#buildObservation:1828` → `Observation.cashFlow.payableCents:1849`, and from the `get_upcoming_obligations` tool. The wages are written at `createLaborSystem:772` (`wagesPayable += settled.amountCents`) and stored at `:913`.

**`--seed 1` probe:** P8 — day 3, `wagesPayableCents:18000`, `payrollDueDay:1`, `payrollDueYearIndex:0`; `upcomingObligationItems(14)` and `(30)` both `items:[]`, `totalCents:0`; `get_upcoming_obligations` returns `ok:true` with `items:[]`. P6c/P7 show `Observation.cashFlow.payableCents:0` while `labour.wagesPayableCents:18000`.

**Impact:** contradicts `lat.md/finance.md#Obligations, tax, and bankruptcy` ("wages payable … feed `Observation.cashFlow` every round so the payable wall is visible without an explicit tool call"). The agent sees no bill and no high-severity payable alert, so it has no observation-driven reason to call `pay_payroll` before the 7-day deadline.

**Fix:** at `labor-system.ts:861`, store `payrollDueDay` as `clock.day + PAYROLL_DEADLINE_DAYS` using absolute-day arithmetic for year rollover (or keep `payrollDueDay` as accrual day and change `upcomingObligationItems:72-75` to include past-due payroll rows with `overdue:true`). Add a `--seed 1` assertion that `cashFlow.payableCents === labour.wagesPayableCents` from day 2 onward.

---

## F4 — Medium: no agent-visible night-pass order or settlement report; the reorder probe is unreachable

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:895` has no pass-order/settlement field; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` has no pass-order tool; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` is engine-internal to the agent.

**Live-caller chain:** `createStandardSystems:145-200` → `runTick:79-82` → `assertSameSystemSet:105-119` / `validateSystemOrder:122-141` — all below the tool surface. Agent calls go through `src/farmbench/runner/dispatcher.ts#invokeTool`, which offers no tool that reads these.

**`--seed 1` probe:** P1 — 427 tools; the only `…order…` tool is `reorder_work_order` (work-queue order), no `get_night_pass_order`; observation keys contain no `passOrder`/`nightClose`/`settlement`. P7 `passOrderKeys` are only work-order keys. P3 proves swaps are rejected *in code* (`tick systems must follow canonical order`), but the agent cannot attempt or observe this through tools.

**Impact:** prompt §3.1/§3.7 ask whether the agent sees the pass order and can try a reorder. It cannot. "Fixed order is live" is true in the engine but not observable, so the agent cannot verify or explain ordering.

**Fix:** add a read-only `get_night_pass_order` tool to `observabilityToolEntries` returning `CANONICAL_SYSTEM_ORDER`, labor/finance indices and the intra-labour sequence from `runNightDomainPasses:537-559`; add a `nightClose` view to `buildObservation` carrying the last Night's pass names and posted totals; improve `validateSystemOrder:133-136` to name the actual inversion pair.

---

## F5 — Medium: `pay_payroll` prices the comp premium from a stale wage basis

**File/symbol:** `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll:60-76` derives `coveredPayCents`/`totalPayCents` from `worker.payAccruedCents`, which `settleWorkerPay:96` zeroed at Night.

**Live-caller chain:** `settleWorkerPay:771` (Night) → `payAccruedCents:0` → agent calls `pay_payroll:24-161` → `coveredShare = 1` fallback at `:70-72` whenever all workers have zero accrual → `workersCompPremiumCents(amountCents)` at `:75`. The bill being paid lives in `labour.wagesPayableCents`, not in `payAccruedCents`.

**`--seed 1` probe:** P2 — after Night, `workerPayAccruedCents:0` while `wagesPayableCents:18000`; the premium basis used by `pay_payroll` is therefore zero for that worker, falling through to the `coveredShare=1` branch regardless of who is covered.

**Impact:** `lat.md/machinery-labor.md#Hiring, morale, and comp` says workers' compensation prices injury cover from payroll; the published premium no longer reflects the actually paid wages, though the boundary checks (`INSUFFICIENT_FUNDS`, partial payment) still hold.

**Fix:** compute each worker's share from `wagesPayableCents` (which survives Night) rather than `payAccruedCents`, e.g. store paid-hours or per-worker payable on the worker seam at settlement and read that in `pay_payroll:60-66`.

---

## F6 — Low: delegated `--seed 1` season goes bankrupt at day 157, truncating settlement evidence

**File/symbol:** `src/farmbench/engine/labor-system.ts#createLaborSystem:772-913` accumulates `wagesPayableCents` without cash payment (cash moves only via `pay_payroll`); `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` rejects calls when `src/farmbench/engine/scoring.ts#isBankrupt` is true.

**Live-caller chain:** `runTick` → `createLaborSystem` nightly → `wagesPayable` grows → `bankruptcyReason` → `dispatcher.ts:1090` returns `BANKRUPT` on `end_day`.

**`--seed 1` probe:** P4 — both reviewed and unreviewed branches stop at `end_day:BANKRUPT`, tick 624/day 157, `wagesPayableCents 942000`, `cashCents −2080546`, `navCents 4001117`; only 624 of 1460 ticks execute. The no-hire CLI year completes all 1460 ticks (`navCents 19359296`).

**Impact:** prompt §3.8's 365-day ordered close cannot be observed with a hired crew. This is adjacent to the documented "profitability floor / fixed-cost calibration" external-data gap (`lat.md/validity-evidence.md#Baselines`) and is not a profitability audit, but it blocks this audit's settlement stage and removes the agent's ability to finish a season.

**Fix:** surface the payable wall (F3) plus the documented high-severity payable alert, and add a `--seed 1` regression that a one-hand farm calling `pay_payroll` each deadline reaches tick 1460; only then treat the remaining loss as an external calibration decision.

---

## F7 — Low: gated labor tools are advertised before the first hire

**File/symbol:** `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries:18-125` and `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries:14-18` declare no `available` predicate, unlike `src/farmbench/tools/registry/delegation.ts#delegationToolEntries:25-340`.

**Live-caller chain:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` assembles these entries; `availableToolsForState` filters only entries with `available`, so `set_autonomy_policy`, `get_worker_performance` and `pay_payroll` appear on a fresh farm, while `verify_task`/`assign_task` (with `available: employed worker exists`) stay hidden.

**`--seed 1` probe:** P1 `availableMorningFreshFarm:true` for `set_autonomy_policy`, `get_worker_performance`, `pay_payroll`; `false` for `verify_task`, `assign_task`, `delegate_work_order`.

**Impact:** `lat.md/scheduler.md#Supervisor hierarchy` says delegation/chore tools appear only once an employed worker exists; three labour tools violate that expectation and return empty/error results, adding noise to a text-only agent's tool list.

**Fix:** add `available: (state) => state.labour?.workers.some(w => w.employed) ?? false` to those three entries, mirroring `delegationToolEntries`, and regenerate `src/farmbench/api-manifest.json`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `settleWorkerPay` ignores review state; unreviewed critical work pays full wages and leaves NAV unchanged |
| F2 | High | Failed-review event emits no notice and drops out of the observation backlog after Night |
| F3 | Medium | `payrollDueDay` is the accrual day, so wages payable vanish from `cashFlow`/`get_upcoming_obligations` |
| F4 | Medium | No pass-order/settlement tool or observation field; reorder probe unreachable from the agent surface |
| F5 | Medium | `pay_payroll` computes workers-comp premium from `payAccruedCents` already zeroed at Night |
| F6 | Low | Delegated `--seed 1` season halts at `BANKRUPT` on day 157, truncating the 365-day settlement evidence |
| F7 | Low | `set_autonomy_policy`/`get_worker_performance`/`pay_payroll` exposed before the first hire |
