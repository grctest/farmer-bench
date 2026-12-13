# Stage 5 - Daily capacity

Does `directCapacityRemaining` cap how many bunches can be sold into the peak close, so a
spike cannot be captured beyond capacity?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sell `florist_direct` up
  to and beyond its 2,400-bunch daily capacity on the holiday close and compare the
  returned `remainingCapacity` and cash.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` :114-124.
- `src/farmbench/tools/registry/market-channels.ts` - capacity read and rejection
  :930-951, sale counter key :935, usage write :1096-1112.
- `src/farmbench/catalog/data/markets/markets.json` - `florist_direct`
  `daily_capacity_units: 2400`, `capacity_unit: bunch`; `flower_cull` 900.
- `src/farmbench/engine/flower-enterprise.ts` demand headroom :460-494.

## Verdict: works

- `directCapacityRemaining(capacity, soldToday)` returns
  `max(0, capacity - soldToday)` with finite/positive validation.
- `sell_direct` rejects with `CAPACITY_EXCEEDED` (naming the requested and remaining
  amount) before any pricing when `remaining < quantity`.
- The sold-today counter is persisted per `channel:crop:unit` day bucket, and the
  florist-demand settlement has its own persisted headroom cap with
  `CAPACITY_EXCEEDED`. A price spike cannot be sold beyond the cap.

No defect found in this stage.

Findings: none.
