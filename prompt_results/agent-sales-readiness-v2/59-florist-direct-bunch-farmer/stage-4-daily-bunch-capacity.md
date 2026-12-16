# Stage 4 - Daily bunch capacity

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `direct-channels.ts#directCapacityRemaining` (110), `#directSalesCounterKey` (16), `market-channels.ts` capacity gate (`:933-960`, `:1145`, `:1374`), `src/farmbench/tools/registry/logistics.ts:422`.

## What works

- `soldToday` is read from the persisted per-day counter keyed `channel:crop:unit` (`marketSalePaths.directSales` with `directSalesDay`/`directSalesYearIndex`), reset on a new day.
- `directCapacityRemaining(capacity, soldToday)` must cover the requested quantity or the call returns `CAPACITY_EXCEEDED` with requested and remaining amounts (`market-channels.ts:946-960`). An over-capacity attempt is rejected, not silently filled.
- On success the counter is incremented by the sold quantity and `remainingCapacity` is returned.

## What is broken

No defect: the cap is enforced at the writer and read by the same helper.

## Fix

None.
