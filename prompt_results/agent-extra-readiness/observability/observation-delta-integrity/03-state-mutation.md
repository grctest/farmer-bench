# Stage 3 - State mutation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

One tool action can legitimately produce all three change kinds at once, and each is settled in state:

- a notice (for example `WORK_ORDER_COMPLETE` emitted by the scheduler,
  scheduler/index.ts:1204-1210, or the dominance notice, finance.ts:3153-3170);
- a work-order change (status/progress updates in `runScheduler`;
  `advanceWorkOrder`, `completeWorkOrder` in scheduler/work-orders.ts);
- a cash movement (posting through `postLedgerEntry`,
  `src/farmbench/engine/ledger.ts`, with `finance.cashCents` re-derived from the journal).

A single `end_phase`/work-order call can therefore exercise every delta branch, which is why the probe is meaningful.

## What is broken or missing

- Not every action produces a posting visible in the *day* slice (a cash change from a non-posting counter, or a posting committed before the day slice was read, can move cash without an accompanying `postings` entry).
- Some actions mutate fields/herds without any count field changing, so the delta's count fields are the only summary and they do not cover those lists.

## Fix

- Add a per-action settlement id to the delta (or require the probe to diff the ledger) so a cash delta is always attributable.
