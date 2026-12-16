# Stage 5 - Daily capacity

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` (110), `src/farmbench/tools/registry/market-channels.ts` capacity gate (`:933-960`), counter key `directSalesCounterKey` (16).

## What works

The florist bunch channel's daily capacity (2,400 bunches) is enforced from the persisted per-day counter keyed `channel:crop:unit`: a sale beyond the remaining capacity returns `CAPACITY_EXCEEDED` and posts nothing. A price spike therefore cannot be captured beyond capacity - the agent is capped per day, however high the close.

## What is broken

No defect: the cap binds exactly when a pulse makes extra volume attractive.

## Fix

None.
