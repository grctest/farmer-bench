# Stage 8 — Evidence and settlement

## Question

After a fixed-seed 365-day year crossed by a bounded sleep, do the TTL, caps, holds and ages show up intact and settled in observable evidence, or does the view reset with the crop-year clock?

## Intended contract (docs)

`lat.md/tools.md#Observations` (lines 19–25): `buildObservation` projects fields, work orders, alerts, deadlines and notices into one view; a paused order surfaces an alert naming recovery tools. `lat.md/scheduler.md#Carry-over and resume` promises bounded retention and a capped bump. `lat.md/simulation.md#Farm state and invariants` says invariants gate every committed tick. `lat.md/provenance-integrity.md#Snapshot integrity` says snapshots are re-verified on read, so the post-boundary diff is trustworthy evidence.

## What works

- The run is real and invariant-clean: end-to-end probe reached `1:27:morning` with `totalTicks: 1564` and `invariantAtEnd: 'ok'`. The work-order record retained its literal fields (`pausedDay: 350`, `pausedYearIndex: 0`), and `WORK_ORDER_COMPLETE` notices were emitted on a real completion in the resume-decision probe.
- Financial lifecycle settlement is observable as evidence: `OPTION_AUTO_SETTLED` notice + `settledOptionIds` at `1:5` (stage 7 probe).
- The tool surface reaches the re-validation state machine: `get_work_order_resume` returned `decisionCode` and `autoCancelPausedDays` both before and after the boundary, and `resume_work_order` returned `WORK_ORDER_PAUSED` (a live rejection, not a crash) after the boundary.

## What is broken or missing for an AI agent

- The view resets in meaning even though state is intact. `WorkOrderObservation` (`observe.ts:273-293`) is a `Pick` of `WorkOrderState` that excludes `pausedDay`, `pausedYearIndex`, `overdueBumps`, and `stale`. At `1:27` the agent sees `status: 'paused_operator'`, `priority: 0`, `dueDay: null` with no signal that 42 days have elapsed and the order should have been cancelled at 21.
- `get_work_order_resume` publishes only the static `autoCancelPausedDays: 21` (`scheduler.ts:898-916`); the resume-decision probe confirms there is no remaining-TTL field. There is no `overdueDays`/`overdueBumps` readout, so "bump budget spent" is indistinguishable from "caps stopped at the boundary".
- The queued-order alert message (`observe.ts:913-914`) prints `priority` and `dueDay` but not an absolute overdue day or bump count, so the one place that does mention priority cannot show the cap either.
- No audit artifact records the boundary crossing: the sleep result (`clock.ts:79-99`) reports requested days, interrupt, and wake triggers only. A reviewer diffing snapshots gets the fields but not the fact that the year rolled or that aging was reset.
- Documentation is internally inconsistent about this exact seam: `lat.md/agent-readiness.md#V2 re-analysis` says `autoResumeDecision` "has no caller", while the current tree has three live callers; `lat.md/testing-readiness.md#Stress horizons and comparability` says carry-over ages reset (true for scheduler) in the same breath as upkeep/lifecycle aging (false for finance lifecycle). An agent grounding on these docs gets contradictory intent.

## Fix

1. Extend `WorkOrderObservation` and the `get_work_order_resume` result with `pausedAbsoluteDay`, `pausedDays`, `pausedDaysRemaining`, `overdueDays`, `overdueBumps`, and `stale`.
2. Have `end_phase` sleep data include the absolute-day delta and a `crossedCropYearBoundary` flag; emit a notice from the Night carry-over pass when a pause/overdue age crosses the boundary.
3. Reconcile the two `lat.md` anchors above with the current implemented state (three live `autoResumeDecision` callers; scheduler carry-over resets, finance lifecycle carries) — proposed text only; this audit did not edit `lat.md/`.

## Evidence citations

`observe.ts:273-293,858-919`; `tools/registry/scheduler.ts:185-204,898-916`; `clock.ts:79-99`; `carry-over.ts:330-350`; probes `e2e.ts` (`afterBoundary`, `resumeAfter`, `lifecycleSnapshot`, `invariantAtEnd`), `resume-decision.ts` (`toolDecisionAtStart`, `telemetry.plannedResumes`), `lifecycle.ts`.
