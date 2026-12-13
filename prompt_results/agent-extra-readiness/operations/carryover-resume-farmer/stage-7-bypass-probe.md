# Stage 7 - Bypass probe

Can a generic cancel path or a Night pass skip the resume decision?

## What works

- Every **resume** entry point consults `autoResumeDecision` (stage 4), so a resume cannot skip the gates.
- The Night stale-cancel and overdue-cancel paths enforce the same numeric caps as the decision (21 days paused, 21 days overdue) before cancelling (`src/farmbench/engine/scheduler/index.ts:2283-2365`), so no order survives past the cap just because the decision was skipped.
- `cancel_work_order` is an explicit agent action with its own authority (`src/farmbench/tools/registry/scheduler.ts:486-532`); cancelling is not a "resume".

## What is broken or missing

- **`FB-07-01` (Low): the Night stale-cancel path does not use the documented single comparator and does not go through the resume decision.** The code compares `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline (`src/farmbench/engine/scheduler/index.ts:2286-2289`) and calls `cancelWorkOrder` directly, while `lat.md/scheduler.md#Carry-over and resume` says `isPastAutoCancelThreshold` is "the single comparator shared by the night stale-cancel path and `autoResumeDecision`". `isPastAutoCancelThreshold`'s live callers are `autoResumeDecision` (`carry-over.ts:686`) and `automation.ts:565` - not the Night path. The Night path also skips `applyResumeCancel`, so it books no sunk cost and emits a `STALE_PAUSED_ORDER` notice instead of `RESUME-CANCEL-...`.
- **`FB-07-02` (Low): the priced cancellation is advisory-only.** `applyResumeCancel` posts `sunkCostCents` to the ledger (`carry-over.ts:784-831`), but `sunkCostPerAcre` - the only input that can make it non-zero (`:640-675`) - is never supplied by any caller (source-wide grep finds only the interface and the read). So the posting is always zero and the mechanism cannot change a decision or the books.
- `cancel_work_order` on a paused order bypasses the resume decision entirely (by design as an explicit action), but it also skips the `applyResumeCancel` notice/sunk-cost path, so the same order gets different bookkeeping depending on who cancels it.

## How to fix

- `FB-07-01`: call `isPastAutoCancelThreshold` in the Night path (or delete the doc claim), and route the cancel through one helper that emits the same notice and optional sunk-cost posting.
- `FB-07-02`: supply a real `sunkCostPerAcre` (e.g. committed input value / acres) from the resume context, or delete the field and the posting.
- Decide whether a manual cancel should share the auto-cancel bookkeeping.

## Evidence

- `src/farmbench/engine/scheduler/index.ts:2283-2365`; `src/farmbench/engine/scheduler/carry-over.ts:105-107,640-675,686,784-831`; `src/farmbench/engine/automation.ts:565`; `src/farmbench/tools/registry/scheduler.ts:486-532`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
