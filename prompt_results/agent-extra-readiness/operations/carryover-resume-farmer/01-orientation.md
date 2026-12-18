# Stage 1 — Orientation: can the agent see paused orders, gates and age?

**Verdict: WORKS with one misleading number.** Paused orders, their age, machine-hold countdown,
overdue age/bumps, window status and attached resume gates are all projected into the observation
and into read tools before the agent acts. The machine-hold countdown is off by one relative to
the release rule (finding F6).

## Design intent

`lat.md/scheduler.md#Carry-over and resume` publishes a bounded lifetime for paused/overdue
orders; `lat.md/tools.md#Agent tools#Observations` says `engine/observe.ts#buildObservation`
projects work orders, alerts and deadlines so an agent can ground itself without hidden state.
`lat.md/tool-catalog.md#Observation and memory` assigns `get_observation` / `get_work_orders` to
phase `'*'`.

## What works (source-verified)

- `src/farmbench/engine/observe.ts#CarryoverObservation` (3623–3644) defines a per-order row with
  `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`,
  `autoCancelDays`, `windowOpen`. `carryoverObservation` (3749–3784) builds it from
  `pausedDays` / `overdueDays` / `resumeWindowOpen` over all paused or overdue orders, and
  `buildObservation` attaches it as `carryover` at line 4370.
- `src/farmbench/engine/observe-views.ts#workOrders` (4820–4864) copies `resumeConditions`
  onto each non-terminal work-order row (4849–4851) alongside `pausedDay`, `pausedYearIndex` and
  `stale`; `observe.ts#WorkOrderObservation` (1948–1972) types the fields.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers `get_work_orders`
  (phase `'*'`, read-only, 450–470) and `get_notices`, so the raw orders and the cancel/overdue
  notices are paginable.
- `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (194–337) publishes
  `pausedOrders[]` with a `predictedClearTick` per paused order (250–264) and the
  `resumeTelemetry` accumulator (329–330).
- `src/farmbench/tools/registry/scheduler.ts#get_work_order_resume` (1176–1244) is a phase-`'*'`
  read that evaluates one order against real state.

Live caller chain: `buildObservation` → `carryoverObservation` → agent prompt;
`buildObservation` → `workOrders` view → `get_observation`; provider → `get_work_orders` /
`get_action_capacity` → the same persisted `state.workOrders`.

## What is broken or missing

- **F6 (medium):** `observe.ts#carryoverObservation` line 3766–3769 computes
  `machineHoldRemainingDays = max(0, MACHINE_HOLD_DAYS - age)`, so it reaches 0 at age 5, while
  `carry-over.ts#isStale` (388–397) only becomes true at `age > 5` and `releaseStaleMachine`
  (405–417) releases at the day-6 Night pass. The agent is told "hold expired" one day early.
- `get_night_resume_plan` (F8, low) is phase `'N'` only; night has zero agent rounds
  (`providers/session.ts:596,776`), so this otherwise-useful view never reaches a provider.
- `get_work_order_resume` reports **manual** eligibility because `resumeContextFor` sets
  `allowOperatorResume: true` (F4); an agent may read `allowed: true` for an operator pause that
  will never auto-resume.

## How to fix

- Change `carryoverObservation`'s countdown to `max(0, MACHINE_HOLD_DAYS + 1 - age)` or publish
  an explicit `releaseAfterDays` field sourced from the same `isStale` comparator.
- Declare `get_night_resume_plan` `phase: '*'` (read-only) or label it operator-only.
- Split `get_work_order_resume` into `allowedManually` and `autoResumeAllowed` as in F4.

## Evidence labels

source-verified for all cited symbols and call chains; committed-artifact for the published
interface; no runtime probe (no fixed-seed dispatcher run was executed).

## Prior audit

Prior stage-1 report claimed paused orders, hold countdown and reasons are visible — still true.
Its boundary concern is now F6 above.
