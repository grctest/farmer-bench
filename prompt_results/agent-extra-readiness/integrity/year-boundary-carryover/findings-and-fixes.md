# Findings and fixes — year-boundary carryover

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result (probe table in [README.md](README.md)). Proposed fixes are precise but were not implemented — this was a research/docs-only audit.

---

## F1 — Critical: paused-order TTL resets at the boundary, so the 21-day auto-cancel never fires

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays:155-161` → `Math.max(0, currentDay - order.pausedDay)` uses a single crop-year day and ignores `order.pausedYearIndex` (`work-orders.ts:283-285`). `carry-over.ts#autoResumeDecision:330-350` applies `AUTO_CANCEL_PAUSED_DAYS = 21` to that reset value; `scheduler/index.ts:1029-1036` performs the night auto-cancel with `completedClock.day - carried.pausedDay >= AUTO_CANCEL_PAUSED_DAYS`.

**Live-caller chain:** `scheduler/index.ts:1032` (night auto-cancel) and `:1098-1104` (`autoResumePlan` → `autoResumeDecision`) ← `carry-over.ts#autoResumePlan:387-395`; `tools/registry/scheduler.ts:898` (`get_work_order_resume`) and `:1029` (`resume_work_order`, mutates order state) ← `autoResumeDecision`.

**`--seed 1` probe:** `probe-helpers.ts` — paused `0:358`, evaluated `1:7`, true elapsed 14 days (`absoluteRunDay`): `pausedDays: 0`, `autoResumeDecision: {action:'resume'}`; at day 365 the same order reads `pausedDays: 7`. `e2e.ts` — `WO-001` paused `0:350`, at `1:27` true elapsed 42 days, `pausedDaysHelper: 0`, `rawCropYearSubtraction: -323`, status still `paused_operator`, invariant `ok`.

**Impact:** `lat.md/scheduler.md#Carry-over and resume` promises bounded auto-cancel, but a paused order can outlive the 21-day cap indefinitely if it spans day 365. The stored `pausedYearIndex` proves the intent existed; the arithmetic never reads it.

**Fix:** (1) add `pausedDaysAbsolute(order, yearIndex, day)` in `carry-over.ts` computing `(yearIndex - order.pausedYearIndex) * 365 + day - order.pausedDay` (or call `core/calendar.ts#absoluteRunDay` on both coordinates); route `pausedDays`, `isStale`, `overdueDays`, and `autoResumeDecision` through it. (2) Change `scheduler/index.ts:1032` to the absolute-day comparison. (3) Pass `absoluteRunDay(clock.yearIndex, clock.day)` as `currentDay` at `scheduler.ts:899`, `:1030`, and `index.ts:1099`. (4) Add a regression test: pause at day 358, evaluate at year 1 day 7, assert `pausedDays === 14` and that the 21-day cancel fires at year 1 day 7.

---

## F2 — Critical: overdue bump and auto-cancel freeze past day 365; no due-year key exists

**File/symbol:** `carry-over.ts#overdueDays:270-276` and `#overdueCancelDue:282-290`, plus `work-orders.ts#isOverdue:1140-1148` — all compare a crop-year `dueDay` to a crop-year `currentDay`. `WorkOrderState` (`work-orders.ts:260-298`) has `dueDay` but **no** `dueYearIndex`, despite the comment at `:272` calling it an "Absolute crop-year day".

**Live-caller chain:** `scheduler/index.ts:1058` (`isOverdue`) → `:1059` (`overdueCancelDue`) → `:1060` cancel / `:1071-1076` bump at `OVERDUE_BUMP_CAP`; notice text at `:1067` uses `overdueDays`. `autoResumeDecision` tool callers compute `windowOpen: order.dueDay === null || state.clock.day <= order.dueDay` (`scheduler.ts:900,1031`), which also becomes false-positive after the wrap.

**`--seed 1` probe:** `overdue.ts` — `proposed` order `dueDay=350`: at `0:355` `priority=4, overdueBumps=4`; at `0:365` `priority=7, overdueBumps=7` (cap honored pre-boundary); at `1:26` true 41 days overdue but `status: 'proposed'`, `priority: 7`, `overdueBumps: 7`, no `overdue_window_closed` notice. `probe-helpers.ts` — at `1:7` (true 22 days overdue) `overdueDays: 0`, `overdueCancelDue: false`, whereas the monotonic expectation is `overdueDays: 22` and cancel due.

**Impact:** `lat.md/scheduler.md#Carry-over and resume` says overdue work "cancel[s] at `OVERDUE_AUTO_CANCEL_DAYS` days". After the boundary a stalled order pins the queue head with a spent bump budget and can never be cancelled — the exact failure the cap/horizon exist to prevent.

**Fix:** (1) Add `dueYearIndex: number | null` to `WorkOrderState` and write it wherever `dueDay` is set (`createWorkOrder`, work-order tools). (2) Make `isOverdue`, `overdueDays`, and `overdueCancelDue` clock-aware and compare absolute days. (3) Update `scheduler/index.ts:1058-1089` and `scheduler.ts:900,1031` to use the absolute comparison. (4) Publish `overdueDays` and `overdueBumps` in the work-order view and notice.

---

## F3 — High: machine hold does not expire when the pause spans the boundary

**File/symbol:** `carry-over.ts#isStale:164-169` and `#releaseStaleMachine:177-183` / `#reassignStaleMachine:193-206` all derive staleness from the resetting `pausedDays`; `MACHINE_HOLD_DAYS = 5` is at `:17`.

**Live-caller chain:** `scheduler/index.ts:772` (`isStale` filter for reassignment), `:787` (`reassignStaleMachine`), `:1047` (nightly `releaseStaleMachine`); the recovery helpers are reachable, so this is a wrong-key defect, not dead code.

**`--seed 1` probe:** `machine-hold.ts` — order paused at `0:363` with `utility_tractor_75` bound, slept 9 days to `1:7`: `trueElapsedDays: 9`, `machineId: 'utility_tractor_75'` (still held), `stale: false`, `pausedDaysHelper: 0`, `isStaleHelper: false`, `releaseStaleMachineWouldRelease: false`, `rawCropYearSubtraction: -356`. Against `MACHINE_HOLD_DAYS = 5`, the hold should have expired 4 days ago.

**Impact:** `lat.md/scheduler.md#Carry-over and resume` says `MACHINE_HOLD_DAYS` bounds retention. A machine committed to a pause just before day 365 stays committed indefinitely past it, and the documented recovery seam (`reassignStaleMachine`) cannot rebind it.

**Fix:** pass a full clock coordinate to `isStale`/`releaseStaleMachine`/`reassignStaleMachine` and compute the absolute paused age from `pausedYearIndex`; update `scheduler/index.ts:772,787,1047` accordingly. Add `stale` and `machineHoldDaysRemaining` to `WorkOrderObservation`.

---

## F4 — High: night `autoResumePlan` is advisory-only, hardcodes an open window, and automatic resume bypasses the state machine

**File/symbol:** `scheduler/index.ts:1098-1124` builds `autoResumePlan(workOrders, …)` with `currentDay: completedClock.day` and `windowOpen: true`, then only counts `resume` decisions into `extendedSystems.resumeTelemetry.plannedResumes` (`carry-over.ts#ResumeTelemetry.plannedResumes:397-404`). It never mutates a work order from the decision. The mutating automatic-resume loops at `index.ts:792-846` (weather/zone) and `:848-908` (machine breakdown) never call `autoResumeDecision` or `resumeConditionsMet`.

**Live-caller chain:** `scheduler/index.ts:1098` → `carry-over.ts#autoResumePlan:387-395` → `#autoResumeDecision:330-384`. `autoResumeDecision` also has the two live tool callers `scheduler.ts:898,1029`, so it is not orphaned — but its night path cannot change a decision.

**`--seed 1` probe:** `resume-decision.ts` — at `0:350`, order `paused_weather`, `dueDay=340` (closed window) and `resumeConditions {min_soil_temp:100, wind_below:0}` (unmet): `get_work_order_resume` returned `cancel/WEATHER_WINDOW_CLOSED` (`sunkCostCents: 0`), while night telemetry reported `plannedResumes: 1` and the order was neither resumed nor cancelled — it stayed `paused_weather` with `priority: 7` from overdue bumps. A second run with the same impossible gates but `pausedDay=20` showed the automatic loop resume it anyway: status `complete` by `0:11`, `telemetry.resumeCount: 1`.

**Impact:** the documented re-validation guarantees (`lat.md/scheduler.md#Carry-over and resume`) — closed window cancels with sunk cost, unmet gates hold — are not applied automatically. `plannedResumes` is a metric that cannot change an outcome, which the audit prompt treats as a finding.

**Fix:** (1) compute real `windowOpen` in the night pass from the order's due-year key and pass the absolute day. (2) Apply each decision: cancel (book `sunkCostCents`) / hold / resume, mutating `workOrders` in the same pass; or remove the call and document that `runScheduler` owns resume. (3) Gate `index.ts:792-846` and `:848-908` on `autoResumeDecision` plus `resumeConditionsMet` so closed windows and unmet gates cannot be auto-resumed. (4) Wire or remove `workOrderResumePriority` (`operational-rule-helpers.ts:8`) and `recordPriorityOverride` (`carry-over.ts:444`), which the public barrels export but no `src/` caller uses.

---

## F5 — Medium: the agent view hides TTL, cap usage and hold state after the boundary

**File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation:273-293` is a `Pick` of `WorkOrderState` containing `priority`, `dueDay`, `pausedReason`, `machineId`, `operatorId`, but not `pausedDay`, `pausedYearIndex`, `overdueBumps`, `stale`, or any remaining-TTL field. The queued alert at `observe.ts:913-914` prints only `priority` and `dueDay`. `tools/registry/scheduler.ts:898-916` returns the constant `autoCancelPausedDays: 21` and the briefing readout at `:185-204` returns raw `pausedDay` with no year or age.

**Live-caller chain:** `observe.ts#buildObservation:858-919` (work orders + alerts) ← `invokeTool(session, 'get_observation')`; `scheduler.ts#get_work_order_resume:846-918` is a registered read-only tool.

**`--seed 1` probe:** `e2e.ts` — at `1:27` with a true 42-day pause, `resumeAfter.data` contains `action: hold`, `autoCancelPausedDays: 21` and no remaining TTL; `afterBoundary.order` has `priority: 0` and no bump/age fields; `lifecycleSnapshot` shows no lifecycle records in the plain opening.

**Impact:** `lat.md/tools.md#Observations` promises the agent sees work-order truth. After the boundary the view is literally unchanged while the semantics reset, so an agent cannot detect or recover from F1–F3.

**Fix:** add `pausedAbsoluteDay`, `pausedDays`, `pausedDaysRemaining`, `overdueDays`, `overdueBumps`, `stale`, and `machineHoldDaysRemaining` to `WorkOrderObservation`, the queued/paused alert messages, and the `get_work_order_resume` result.

---

## F6 — Medium: two published resume helpers have no live caller

**File/symbol:** `src/farmbench/engine/operational-rule-helpers.ts#workOrderResumePriority:8` and `src/farmbench/engine/scheduler/carry-over.ts#recordPriorityOverride:444-451`. Both are re-exported publicly (`public/engine-misc.ts:104`, `public/engine.ts:742`) but a `grep` over `src/` finds no call site — only definitions and barrel re-exports. `lat.md/engine-support.md#Rules and calibration` names `workOrderResumePriority` and `autoResumeAllowed` as the resume-policy helpers; by contrast `autoResumeAllowed` *is* live at `scheduler.ts:890`.

**`--seed 1` probe:** source trace (no probe output can make an uncalled function live): call sites for `workOrderResumePriority` = 0 in `src/`, call sites for `recordPriorityOverride` = 0 in `src/`; `sortPausedOrdersForResume` and `resumeConditionsMet` each have live callers, confirming the grep method.

**Impact:** the audit prompt treats a published helper with no caller as a defect; agents reading the public barrel may assume priority overrides and resume-priority policy are applied when they are not.

**Fix:** wire `workOrderResumePriority` into `sortWorkOrders`/`autoResumePlan` and call `recordPriorityOverride` from `reorderWorkOrder` (and the agent priority tool), or delete both exports and update `lat.md/engine-support.md#Rules and calibration`.

---

## F7 — Low: design docs disagree about this exact seam

**File/symbol / docs:** `lat.md/agent-readiness.md#Agent readiness audits#V2 re-analysis (current implemented state):15` says "`autoResumeDecision` has no caller"; the current tree has the three live callers listed in F4. `lat.md/testing-readiness.md#Stress horizons and comparability:17` says "Carry-over and upkeep ages are keyed to crop-year day and reset at the year boundary" — confirmed for scheduler carry-over (F1–F3) but false for `financialLifecyclesNight`, whose probe (`lifecycle.ts`) settled an option correctly at `1:5`.

**Live-caller / probe evidence:** `scheduler.ts:898,1029` and `index.ts:1098` (callers); probe `lifecycle.ts` (`expiredAtYear1Day5: true`, `OPTION_AUTO_SETTLED`, `viaFinancialLifecyclesNight.status: 'expired'`).

**Impact:** an agent grounding on these docs cannot tell which aging mechanism is broken; `lat.md` is the project's stated design source (`AGENTS.md`), so contradictory anchors misdirect the audit.

**Fix:** update those two anchors to the current implemented state: `autoResumeDecision` has three live callers (one advisory); scheduler TTL/hold/overdue ages reset at the boundary, finance lifecycle expiries carry. (Proposed text only — no `lat.md/` file was edited by this audit.)

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Paused TTL/auto-cancel resets: 42 true days paused, `pausedDays=0`, raw subtraction `-323`, still paused |
| F2 | Critical | Overdue bump/cancel freeze: 41 true days overdue, bumps stuck at 7, no `overdue_window_closed` |
| F3 | High | Machine hold stuck across boundary: 9 days elapsed, machine still bound, `isStale=false` |
| F4 | High | Night `autoResumePlan` advisory + `windowOpen: true`; unmet-gate order auto-resumed elsewhere |
| F5 | Medium | Work-order view hides TTL, `overdueBumps`, `stale`; agent cannot see the reset |
| F6 | Medium | `workOrderResumePriority` and `recordPriorityOverride` published with no live caller |
| F7 | Low | `lat.md` anchors contradict current caller wiring and lifecycle keying |
