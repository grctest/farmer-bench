# Stage 2 - Seeded daily path

Does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed
across repeated runs?

- Probe command (intended): `bun run farmbench smoke --seed 1` twice with the same seed
  and diff `get_market_prices` output at the same day; then `--seed 2` and compare
  direction.
- Fixed seed: `--seed 1` (second seed: 2).
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#stepMarketPrices` :574-648,
  `#seasonalMarketFactor` :547-571.
- `src/farmbench/engine/market-system.ts#createMarketSystem` :436-520 - `stepMarketPrices`
  called every tick with `clock.day/phase/yearIndex` (:471-477); `price_spike` event
  overlay :461-518.
- `src/farmbench/engine/systems.ts:207` - market system registered in the tick chain.

## Verdict: works

- The step is a pure function of `(state, seed, day, phase, yearIndex)`: it returns
  unchanged unless phase is `evening`, and draws from `normal(seed, 'markets', day, ...)`
  with per-crop coordinates, so the same seed and day reproduce the same close.
- It is mean-reverting: `deviation = (1 - DAILY_MEAN_REVERSION) * priorDeviation +
  commonShock + cropShock` with `DAILY_MEAN_REVERSION = 0.12`, and the target is
  `basePriceCents * seasonalFactor(day)`.
- The market system is a registered tick system and runs on the same clock the sale
  reads, so a sale cannot price against a stale close.
- The `price_spike` event multiplies the unshocked baseline into `pricesCents` without
  compounding (`basePricesCents` is left as the baseline, :500-518).

No defect found in this stage.

Findings: none.
