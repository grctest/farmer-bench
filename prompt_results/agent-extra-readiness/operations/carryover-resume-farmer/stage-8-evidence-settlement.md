# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the rules hold, or is it cosmetic?

## What works

- Pause and resume state is persisted on the order (`pausedDay`, `pausedYearIndex`, `pausedReason`, `resumeConditions`, `stale`, `resumeAfterTick`), so it is in snapshots and the canonical hash (`src/farmbench/engine/scheduler/work-orders.ts` `WorkOrderState`; `src/farmbench/persistence/run-store.ts#commitPhaseImpl`).
- Resume telemetry records decisions: `recordResume`, `recordIdlePausedHours`, `recordPriorityOverride` (`src/farmbench/engine/scheduler/carry-over.ts:844-916`), persisted in `extendedSystems.resumeTelemetry` and surfaced by `get_work_order_resume` / `get_night_resume_plan`.
- Cancellations emit durable notices with deterministic ids (`STALE_PAUSED_ORDER`, `OVERDUE_ORDER`, `RESUME-CANCEL-...`, `src/farmbench/engine/scheduler/index.ts:2290-2300,2336-2350`; `carry-over.ts:815-830`).
- The observation and the Night plan expose age, caps, window state and decisions to the agent (`src/farmbench/engine/observe.ts:3130-3165`; `src/farmbench/tools/registry/scheduler.ts:1463-1510`).

## What is broken or missing

- The evidence is notice-based, not a decision log: there is no per-order record of `{decision, code, daysPaused, overdueDays, cap, tick}` persisted; `resumeTelemetry` aggregates resumes but not holds/cancels, and the `STALE_PAUSED_ORDER` path does not go through the telemetry at all (`FB-07-01`).
- `sunkCostCents` reported by the preview is always 0 in practice (`FB-07-02`), so the one priced outcome is not evidenced.
- The machine-hold readout is off by one (`FB-07-03`), so a year's observation trail can show `machineHoldRemainingDays: 0` while the machine is still held.
- No manifest field summarizes pauses/resumes/cancels for an attempt; runtime behavior was **not re-probed**.

## How to fix

- Persist a bounded `resumeDecisions` log (order id, tick, daysPaused, overdueDays, decision, code, cap applied) alongside `resumeTelemetry`, and feed it from every path (Night, tools, plan).
- Include the same log in the attempt manifest summary.

## Evidence

- `src/farmbench/engine/scheduler/carry-over.ts:844-916`; `src/farmbench/engine/scheduler/index.ts:2283-2365`; `src/farmbench/engine/observe.ts:3130-3165`; `src/farmbench/tools/registry/scheduler.ts:1463-1510`; `src/farmbench/persistence/run-store.ts:1178-1235`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
