# Stage 1 — Orientation

## Question

Does the agent see the night-pass order, delegation review state and payroll inputs before it acts?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` fixes one canonical system order: clock → climate → … → labor → markets → … → finance → scoring → observation. `lat.md/scheduler.md#Supervisor hierarchy` says `get_delegation_status`, `get_task_queue`, `get_org_chart` and `verify_task` expose the hierarchy and review state, and that the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed. `lat.md/tools.md#Observations` says `buildObservation` publishes cash flow, a `readiness` view and work orders so a text-only agent can reason about delegation without hidden-state lookups. `lat.md/finance.md#Obligations, tax, and bankruptcy` states that wages payable feed `Observation.cashFlow` every round.

## What works

- The instrumented observation carries the payroll/finance inputs: `--seed 1` P1/P6c show `finance {cashCents, debtCents, operatingLineCents, navCents}` and `cashFlow {horizonDays:14, payableCents, overdueCents, runwayDays, critical}`, plus `readiness {crew, herdCare}`.
- Read-only review tools are reachable on a fresh farm: P1 lists `get_delegation_status`, `get_task_queue`, `get_worker_performance`, `get_org_chart`, `get_nav_breakdown` as available; the write-side `verify_task`, `assign_task`, `delegate_work_order` correctly unlock only after `hire_worker`.
- Before Night, an unreviewed critical task is actively flagged: P7 shows `reviewBacklog {criticalUnreviewed:1, taskIds:["TASK-0-1-1"]}` and an alert `crew:review_backlog` saying "call get_task_queue and verify_task before Night" — built from `src/farmbench/engine/observe.ts#buildObservation:1511` through `:1665` and `:2044`.
- The canonical order is a real constant, not prose: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` places labor at index 9 and finance at 13 (P1 confirms these exact indices).

## What is broken or missing for an AI agent

- **No pass order in the observation or tools.** P1 observation keys contain no `nightClose`, `passOrder`, `systemOrder` or settlement field; P7 `passOrderKeys` are only `workOrderCount`/`workOrderIds`/`workOrders`. The only `…order…` tool is `reorder_work_order`, which reorders the *work-queue*, not Night passes. An agent cannot see or reason about the fixed delegation→performance→finance sequence through the public tool surface.
- **Payroll inputs are present but wrong at runtime.** With `wagesPayableCents:18000` on day 3, `Observation.cashFlow.payableCents` is `0` (P6c) and `get_upcoming_obligations` returns `items:[]` (P8) because `src/farmbench/engine/labor-system.ts#createLaborSystem:861` records `payrollDueDay = clock.day` (the accrual day) and `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:72-75` drops any item whose ordinal precedes the horizon start. The `$180` bill is invisible from day 2 onward.
- **Availability is inconsistent on a fresh no-crew farm.** P1 shows `set_autonomy_policy`, `get_worker_performance` and `pay_payroll` exposed before the first hire (they then return `FOREMAN_NOT_AUTHORISED`/empty results), while `verify_task` and `assign_task` are hidden. `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries:18-125` and `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries:14-18` declare no `available` predicate, unlike the delegation group.

## Fix

1. Add a read-only `get_night_pass_order` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning `CANONICAL_SYSTEM_ORDER`, the labor/finance indices and the intra-labour sequence from `src/farmbench/engine/labor-system.ts#runNightDomainPasses:537`; expose a compact `nightClose` view from `src/farmbench/engine/observe.ts#buildObservation:895`.
2. Store `payrollDueDay` as the actual deadline (`clock.day + PAYROLL_DEADLINE_DAYS`, year-rollover-safe) at `labor-system.ts:861`, or change `upcomingObligationItems:72-75` to keep past-due payroll rows with `overdue:true` so `cashFlow`/`get_upcoming_obligations` report them.
3. Add the same `available` predicate used by the delegation tools to `laborPerformanceToolEntries` and `laborPayrollToolEntries` so gated tools stay hidden until the first hire.

## Evidence citations

`--seed 1` probes P1, P6c, P7, P8 (README table); `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`; `src/farmbench/engine/observe.ts#buildObservation:895`, `#criticalUnreviewed:1511`, `#reviewBacklogAlert:1665`, `#reviewBacklogView:2044`, `#financeView:1993`, `#cashFlowView:1828`; `src/farmbench/engine/labor-system.ts#createLaborSystem:856-877`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:55-103`; `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries:18-125`; `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries:14-18`.
