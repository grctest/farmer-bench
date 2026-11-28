# Stage 5 — Daily capacity

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/marketing-channels.md#Marketing channels#Direct channels`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` attempting more bunches than capacity; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent); committed proxy delta 4,946c seed 3 (**committed-artifact**) has no over-capacity arm.
- Source symbols inspected: `engine/direct-channels.ts#directCapacityRemaining` (`:115-126`), `#directSalesCounterKey` (`:21-27`); `tools/registry/market-channels.ts:713-727` and `:466-471`; catalog `markets.json:91-106` (`florist_direct`, 2,400 bunches/day, `capacity_unit: 'bunch'`).

A spike cannot be captured beyond the daily bunch cap; the counter key keeps writer and reader on the same bucket.
