# Stage 1 — Orientation

**Question:** does the agent see the night-pass order, delegation review state and payroll inputs?

## What works (source-verified)

- **Ordered system list is published in the observation.** `src/farmbench/engine/observe.ts#Observation`
  declares `readonly systems: readonly TickSystemName[]` (`:2707`), and `buildObservation` fills it
  at `:4369` with `options.systemNames ?? observedSystemNames(state)`. `observedSystemNames`
  (`:3739-3747`) delegates to `standardSystemNames`, so the agent sees `labor` before `finance` in
  the same list that `runTick` executes. Live caller chain: `dispatcher`/`facade` →
  `buildObservation` → `observedSystemNames` → `standardSystemNames`.
- **Review state is published.** `Observation.reviewBacklog` is declared at
  `observe.ts:3348-3351` (`criticalUnreviewed`, `taskIds`) and populated at `:4642-4649` from
  `criticalUnreviewed`. `observe-views.ts:4986-4997` raises a medium `crew:review_backlog` alert:
  *"N critical delegated task(s) unreviewed; call get_task_queue and verify_task before Night"*
  with `enablingTool: 'get_task_queue'`. Per-foreman projection (`pendingCritical`,
  `projectedAutoVerified`, `projectedFailsClosed`) is published via
  `delegationPolicyObservations` (`src/farmbench/engine/delegation.ts:494-521`, wired at
  `observe.ts:4634-4637` into `readiness.delegationPolicies`), using the *same*
  `nightAutoVerify`/overdue authority as the Night pass.
- **Review tools are registered and reachable.** `src/farmbench/tools/registry/delegation.ts`
  registers `verify_task` (`:69-116`, phase `M/A/E`) and `get_task_queue` (`:136-158`, phase `*`);
  `get_task_queue` returns each task's `status`, `assignedBy`, `manager`, `progress` and review
  outcome. `delegationToolEntries` also exposes `get_delegation_status`/`get_org_chart`.
- **Payroll inputs are published.** `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection`
  (`:4342-4356`) returns `payAccruedCents`, `withheldPayCents`, `payrollOverdueDays`,
  `assessedPenaltyCents`, `lastPenaltyNight`, `rampDaysRemaining`; it is attached to each crew row
  by `observe.ts:4630`. The task record itself carries `status`, `reviewState`, `reviewSource`,
  `hours`, `workerId` (`src/farmbench/engine/state/foundation-seams.ts#TaskAssignmentState`).
- **The wage bill and its withheld share are queryable.** `get_upcoming_obligations` includes wages
  through `finance/obligations-night.ts#upcomingObligationItems`; `pay_payroll` returns
  `reviewWithheldCents` in its result data (`tools/registry/labor-payroll.ts:215-218`).

## Gaps

- The *inner* `runNightDomainPasses` sequence (delegation → reliability → performance → …) is not a
  published named list; only the top-level system list is. See stage 3 / finding F3.
- There is no single "why payroll/score was blocked" report: the evidence exists but is split across
  `reviewBacklog`, the crew alert, notices and `get_task_queue`.

## Fix

- Publish the inner pass list beside `Observation.systems`, or fold it into `delegationPolicies`
  as an ordered `nightPasses` field. Consolidate the withhold reason into the crew alert payload.

## Resolved since prior audit

- The prior report's "night pass order is not published" gap is **resolved**: `Observation.systems`
  (`observe.ts:2707`, `:4369`) now publishes the canonical ordered list.
- The prior report's "unreviewed critical items are not summarized" gap is **resolved**:
  `observe.ts:3348,4642-4649` + `observe-views.ts:4986-4997`.

## Evidence

source-verified; no runtime probe (operator-forbidden).
