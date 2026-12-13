# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 0 · Medium 0 · Low 5.

- [FB-07-01 - Night stale-cancel bypasses the documented single comparator and the resume-decision bookkeeping (Low)](#fb-07-01)
- [FB-07-02 - The priced cancellation is advisory-only: sunkCostPerAcre has no caller (Low)](#fb-07-02)
- [FB-07-03 - machineHoldRemainingDays is off by one against the actual release (Low)](#fb-07-03)
- [FB-07-04 - set_resume_conditions mutates terminal orders (Low)](#fb-07-04)
- [FB-07-05 - Operator pauses are auto-resumed after a machine repair, contrary to the doc (Low)](#fb-07-05)

## FB-07-01

**Night stale-cancel bypasses the documented single comparator and the resume-decision bookkeeping.** Low.

- Where: `src/farmbench/engine/scheduler/index.ts:2286-2289` (inline `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` + `cancelWorkOrder`); authority `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` (`:105-107`), `#applyResumeCancel` (`:784-831`); doc `lat.md/scheduler.md#Carry-over and resume`.
- Live-caller chain: `runTick` -> scheduler Night carry-over block -> direct compare/cancel; versus resume path `autoResumeDecision` -> `isPastAutoCancelThreshold` -> `applyResumeCancel`.
- Why it is a defect: the doc claims one shared comparator; the Night path re-derives it and skips the notice/sunk-cost helper, so the same order has different bookkeeping depending on the path.
- Fix: call the helper and share one cancel function.
- Evidence status: source-verified; not re-probed.

## FB-07-02

**The priced cancellation is advisory-only.** Low.

- Where: `src/farmbench/engine/scheduler/carry-over.ts:640-641,672-675,784-831`.
- Live-caller chain: `resume_work_order` / `activate_work_order` / Night resume -> `autoResumeDecision` -> `sunkCostCents` (always 0 because `sunkCostPerAcre` is never supplied) -> `applyResumeCancel`.
- Why it is a defect: a published context field with no caller makes the documented sunk-cost booking inert; the metric cannot change a decision or the books.
- Fix: supply a real `sunkCostPerAcre` from the caller, or delete the field and the posting.
- Evidence status: source-verified; not re-probed.

## FB-07-03

**machineHoldRemainingDays is off by one against the actual release.** Low.

- Where: `src/farmbench/engine/observe.ts:3147-3150` (readout) versus `src/farmbench/engine/scheduler/carry-over.ts:397-427` (`isStale`: age > `MACHINE_HOLD_DAYS`).
- Live-caller chain: `carryoverObservation` -> agent; `releaseStaleMachine` <- Night carry-over block (`scheduler/index.ts:2301-2305`).
- Why it is a defect: at age 5 the observation says 0 days remain, but the machine is released only at age 6.
- Fix: align the formula with the `>` boundary or expose the absolute expiry day.
- Evidence status: source-verified; not re-probed.

## FB-07-04

**set_resume_conditions mutates terminal orders.** Low.

- Where: `src/farmbench/tools/registry/scheduler.ts:1224-1285`; `src/farmbench/engine/scheduler/carry-over.ts:206-219`.
- Live-caller chain: `set_resume_conditions` tool -> `setResumeConditions`/`clearResumeConditions` on any existing order.
- Why it is a defect: the description promises a paused order, but a complete/cancelled/failed order can be mutated after settlement; no resume decision will ever read the gates.
- Fix: refuse non-paused orders with a domain code.
- Evidence status: source-verified; not re-probed.

## FB-07-05

**Operator pauses are auto-resumed after a machine repair, contrary to the doc.** Low.

- Where: `src/farmbench/engine/scheduler/index.ts:1783-1870` (`allowOperatorResume: true` for `paused_operator` + `machine breakdown`); `src/farmbench/engine/scheduler/carry-over.ts:739-748`.
- Live-caller chain: scheduler Night pass -> repaired-machine recovery loop -> `autoResumeDecision(..., allowOperatorResume: true)` -> `resumeWorkOrder`.
- Why it is a defect: `lat.md/scheduler.md#Carry-over and resume` states an operator pause is never auto-resumed; the engine has a deliberate exception that the doc does not mention.
- Fix: document the exception, or remove the flag and let the agent resume.
- Evidence status: source-verified; not re-probed.
