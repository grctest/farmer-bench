# Stage 5 — Daily capacity

Intent: `directCapacityRemaining` must cap how many bunches can be sold into the peak close (`lat.md/marketing-channels#Direct channels`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `directCapacityRemaining` (`engine/direct-channels.ts:115-126`; callers from caller map: `market-channels.ts:715,724,882,1066`, `logistics.ts:419`), `directSalesCounterKey` (`:21-27`), catalog `florist_direct` capacity 2,400 bunches/day (`catalog/data/markets/markets.json`), per-day counters `marketSalePaths.directSalesDay` (`market-channels.ts:700-706`).

- The gate refuses a direct sale when `directCapacityRemaining(capacity, soldToday) < quantity` with code `CAPACITY_EXCEEDED` and reports `remaining` (`market-channels.ts:713-727`). Counters are keyed `channel:crop:unit` via `directSalesCounterKey` (`:705`), so bunch sales from `florist_direct` are counted separately from pound sales to `oil_crush`.
- The counter resets on a new `clock.day`/`yearIndex` (`:701-704`), so a holiday spike cannot be captured beyond the published daily capacity.
- `market-channels.ts:882,1066` also checks post-sale remaining capacity for standing/counter bookkeeping, keeping the counter and capacity read on one helper.

**Verdict:** `works` — capacity enforced on the live sale path.

**Findings:** none functional; no runtime peak-quantity probe was completed (F-04).
