# Stage 8 - Evidence and settlement over a 365-day year

## Design intent

A fixed-seed 365-day year should produce observable evidence that every
enterprise's orders make progress, not just that one queue drains.

## What the code does

- 365 days x 4 phases = 1,460 ticks (`src/farmbench/engine/clock.ts:99-127`,
  `DAYS_PER_CROP_YEAR` from `src/farmbench/core/calendar.ts`).
- Progress is observable per order: `progressPct`, `doneAcres`, status and
  `pausedReason` in `WorkOrderObservation` (`observe.ts:1653-1682`), plus
  carryover fields (`:3129-3165`) and completion notices.
- Settlement: completed orders flow through the crop completion gate and
  ledger postings inside the scheduler system (`scheduler/index.ts:2452-2490`);
  the work-order sequence is persisted (`workOrderIdSequence`,
  `allocateWorkOrderId`, `work-orders.ts:45`).

## What works

The evidence surface exists (per-order progress plus notices plus capacity
counters), and the ID allocator persists a high-water mark so replayed or
rejected proposals cannot collide (`lat.md/scheduler.md#Work orders`).

## What is broken or missing

- No committed 365-day multi-enterprise artifact exists; no scripted scenario is
  named for shared-queue fairness (`src/farmbench/runner/scenario-library.ts`).
- Because enterprise identity is field-derived (F1) and priorities are zero
  (F2), a season can look "fair" while never exercising enterprise arbitration
  at all - the evidence would not distinguish the two.
- Whether the season is profitable is outside this lens and was not measured.

## How to fix

1. Populate `enterpriseId` and allow creation-time priorities (F1/F2).
2. Add a fixed-seed scripted scenario with two enterprises and a deliberately
   asymmetric priority feed; record per-enterprise dispatch counts, max queue
   wait and end-of-year NAV. Store results under `prompt_results/`, never as a
   new golden without the explicit golden-update procedure
   (`scripts/check-golden-updates.ts`).
3. Add a unit test that `selectNextQueuedOrder` returns the starved order at 40
   ticks even when a higher-priority order is queued (the helper-level test
   already exists in `tests/unit/engine/queue-discipline.test.ts`; extend it to a
   two-enterprise queue).

## Runtime status

Not re-probed. No 365-day run, dispatcher probe or model provider was executed.
