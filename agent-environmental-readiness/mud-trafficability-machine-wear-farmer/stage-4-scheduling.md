# Stage 4 — Scheduling

The agent expects the scheduler to refuse or reschedule blocked work, not merely warn. Here the scheduler genuinely withholds unfit work — that is the strongest part of the loop — but there is no fit-aware reschedule, so blocked work idles until it auto-cancels.

## What works

- `runScheduler` is wrapped by `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:981-987`, call at `:1140-1146`) and enforces the trafficability gate in three places:
  - queued dispatch: an order on an undefined/untrafficable field or one blocked by `infrastructureBlocksField` is skipped (`scheduler/index.ts:522-529`);
  - paused-order resume: same gate (`:827-837`);
  - breakdown recovery resume: same gate (`:869-879`).
- Work-order creation is also gated upstream with a real domain rejection (`FIELD_NOT_TRAFFICABLE`, `registry-work-order-planting.ts:198-200`, `:893-894`; `registry-work-order-harvest.ts:70-72`, `:296-297`), so an agent cannot accidentally commit an unfit order through the common tools. [[lat.md/scheduler#Work orders]]
- Capacity, qualification, daylight, and truck-slot rules are real and deterministic (`scheduler/index.ts:511-545`, `operatorQualifiedForOperation`), so when a field *is* fit, work actually progresses and completes. [[lat.md/scheduler#Capacity]]
- Work orders carry progress, status, and resume conditions (`scheduler/work-orders.ts#WorkOrderState`, `scheduler/carry-over.ts#setResumeConditions`). [[lat.md/scheduler#Carry-over and resume]]
- Fuel/wear costs post only for progressed work (`scheduler/index.ts#postWorkOrderCosts:930-971`), so unfit work is not charged.

## What is broken or missing for an AI agent

- **Withheld work is not rescheduled on fit (F-09).** A queued order on an unfit field is simply `continue`d (`:525`); it neither fails with a reason visible to the agent nor gains a "wait for fit" resume condition. The observation shows a queued order, but no alert names `manage_work_windows` or a fit-wait tool.
- **Overdue orders auto-cancel.** The carry-over/Night pass bumps overdue priority up to `OVERDUE_BUMP_CAP` and, past `OVERDUE_AUTO_CANCEL_DAYS`, cancels with `overdue_window_closed` (`scheduler/index.ts:1051-1087`, notices at `:1062-1067`). Blocked work therefore converts into a silent lost opportunity plus a notice, not a later automatic execution. The published `autoResumeDecision` re-validation state machine (`scheduler/carry-over.ts`) has **no production caller** (only public-barrel exports), so the documented "hold until fresh conditions are observed" behavior is not live. [[lat.md/scheduler#Carry-over and resume]]
- **Order creation gates on a stale snapshot** (stage 2): `field.trafficable` is the nightly value from `agronomy.ts:859`, so an order created the next morning may be accepted on soil that has since changed.
- **No forced-work choice (F-02).** Because creation rejects unfit fields outright, the scheduler never sees a "work through mud" order; the agent cannot trade wear against timeliness. The audit's scheduling question — does the scheduler *refuse or reschedule* blocked work — is answered: it refuses, but does not reschedule.
- **`rest_until_fit` does not wait for the field (F-06).** The dispatcher primitive at `dispatcher.ts:1263-1290` is an owner-recovery sleep with no soil read, so the agent's only apparent wait tool does not help scheduling around a saturated field.

## How to fix

- When dispatch hits `!field.trafficable`, call `soilTrafficabilityReason` and write a bounded resume condition (e.g. `resumeWhen:'trafficable'`) plus a `work_order` alert with `enablingTool:'manage_work_windows'`; clear it automatically when the nightly pass flips the field fit.
- Wire `autoResumeDecision` (`scheduler/carry-over.ts`) into the Night scheduler pass so fit-gated orders resume on fresh conditions instead of drifting to `overdue_window_closed`. [[lat.md/scheduler#Carry-over and resume]]
- Re-evaluate `isTrafficable(field.soil)` at order creation and dispatch rather than trusting the stored boolean, and add an explicit `trafficOverride` path (with F-01 wear/fuel consequences) so the scheduler can process forced work honestly.
- Add a fixed-seed test: create an order on a field that flips unfit, advance time, and assert either a fit-based resume or a surfaced alert naming the enabling tool.

## Evidence

Source-verified: `scheduler/index.ts:522-529,511-545,827-837,869-879,981-987,1051-1087,1140-1146`; `registry-work-order-planting.ts:198-200,893-894`; `registry-work-order-harvest.ts:70-72,296-297`; `agronomy.ts:859`; `dispatcher.ts:1263-1290`; public barrels for `autoResumeDecision`. No runtime probe (EIO/no `bun`), see folder README.
