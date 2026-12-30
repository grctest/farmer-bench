# Stage 8 — Settlement and evidence

**Status: per-day settlement works; a full 365-day season probe was not run (gap F8).**

## What must happen

A fixed-seed year shows the florist premium net of labour actually landing in cash,
receivables, NAV or buyer standing, with a matching inventory debit — not cosmetic.

## Inspected source

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- `src/farmbench/engine/markets.ts#sellSpotLot`, `#IGNORED_SALE_PRICE_ARGS`.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`.
- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`,
  `#flowerEnterpriseObservation`.
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`.

## Fixed-seed probe (`--seed 1`) ledger trail

Sequence through the dispatcher on one fresh run:

| Step | Code | Cash effect | Notes |
|---|---|---|---|
| Sale 100 `florist_a` @ 709 | OK | +64,900 | gross 70,900 − labour 6,000 |
| Sale 100 `florist_a` @ 709 (forged price 99,999 ignored) | OK | +64,900 | `ignoredArgs` echoed |
| Sale 50 `florist_b` @ 653 | OK | +29,650 | gross 32,650 − labour 3,000 |
| Cull 25 to `florist_direct` | UNACCEPTED_GRADE | −625 | 25 c/bunch disposal |
| 2,400 bunches at cap | OK | +1,558,400 | gross 1,701,600 − labour 144,000 |
| 1 bunch over cap | CAPACITY_EXCEEDED | 0 | `remaining: 0` |

Net cash on the first run: `9,600,000 → 9,758,825` (**+158,825 c**), inventory
debited in every OK sale, and `observation.flowerEnterprise.revenueCents = 174,450`
matches the sum of the three sales (70,900 + 70,900 + 32,650). Seed 2 reproduces the
same codes and ledger direction.

## Assessment

- Cash, inventory and NAV (via inventory) really move; the price is engine-derived;
  the capacity cap and grade gate bind; the result is not cosmetic.
- **Finding F3** (seen here): the enterprise budget reports `labourCents: 0` despite
  159,000 c of direct labour, so revenue lands but the reported margin is wrong.
- **Finding F5:** `settle_florist_demand` settles 100 bunches at 65,000 c (flat 650,
  no premium/labour), confirming a second price authority.
- **Gap F8:** the full 365-day loop (plant → 4 cuts → daily sales across the season)
  was not ticked; it is capped by the probe budget. The per-sale settlement, cap,
  grade, price and labour mechanics are each proven live, but a season-level cash and
  standing trajectory (especially the always-−2 standing bug's compounding) is
  unverified.
