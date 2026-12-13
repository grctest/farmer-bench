# Stage 1 - Orientation

Does a price-observation tool expose the seeded price path, the current evening close and
the holiday pulse days before any sale is attempted?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `get_market_prices`
  and `manage_markets {action: "bid", crop: "cut_flowers"}`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/tools/registry/observe.ts#get_market_prices` :886-897 - returns the whole
  `MarketState` (`pricesCents`, `priceProfiles`, `priceProvenance`, `lastClose`).
- `src/farmbench/tools/registry/market-rhythm.ts#manage_markets` :44-140 - `bid` branch.
- `src/farmbench/engine/markets.ts#marketPrice` :651-653,
  `#marketPriceProvenance` :536-544.

## Verdict: works

- `get_market_prices` exposes the seeded path as `pricesCents`, the evening close as
  `lastClose`, the seasonal profile (including `preHarvestPeakDay`/`harvestPeakDay`) as
  `priceProfiles`, and the quote provenance per crop. An agent can read the holiday peak
  days and the current close before selling.
- `marketPrice` reads the same `pricesCents` the evening step writes, so the observed
  quote is the settlement quote.

Minor navigation gap: `manage_markets action=bid crop=cut_flowers` returns
`NON_BUSHEL_LOT` through `bushelOnlyCropBlock` (`market-rhythm.ts:87-106`) even though a
per-bunch close exists; the agent must use `get_market_prices` instead. Filed as F64-03.

Findings: F64-03.
