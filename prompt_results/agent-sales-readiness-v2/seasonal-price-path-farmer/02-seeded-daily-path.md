# 02 · Seeded daily path — `stepMarketPrices` deterministic and mean-reverting

**Verdict: PASS (live caller verified)** `[source-verified]`

## Chain

`createStandardSystems` → `createMarketSystem(options.grainHandling)`
(`engine/systems.ts:196`) → per tick `stepMarketPrices(market, seed, clock.day,
clock.phase, clock.yearIndex)` (`engine/market-system.ts:339-345`) →
`stepMarketPrices` (`engine/markets.ts:467-541`).

## Behaviour verified in source

- **Evening-only, idempotent:** non-evening phases return state unchanged
  (`markets.ts:480`); a repeated close for the same `(yearIndex, day)` returns
  state unchanged via `lastClose` (`markets.ts:481-483`).
- **Deterministic:** shocks are pure `normal(seed, 'markets', day, coordinate, …)`
  draws (`markets.ts:486-494,516-524`); the common shock coordinate is
  `rngPhaseCoordinate(yearIndex,'evening','market','crop-index')`, per-crop shocks
  add the crop name. Same seed + day ⇒ same draw, no wall-clock or Math.random
  (`engine/markets.ts` imports `normal` from `core/rng.ts`).
- **Mean-reverting:** log-deviation from the seasonal target decays at
  `DAILY_MEAN_REVERSION = 0.12`, innovation = common 0.006 + crop 0.012 daily vol,
  with lognormal variance correction (`markets.ts:375-379,495-498,525-533`).
  Stationary sd ≈ √(0.006²+0.012²)/(1−0.88²) ≈ 2.8% — noise is smaller than the
  seasonal pulses (stage 03), so pulse timing is not drowned by noise.
- **Base for event overlays:** the step reads `basePricesCents ?? pricesCents`
  (the unshocked close) so spikes/rhythm overlays never compound into the
  deviation (`markets.ts:500-504`), and writes both `pricesCents` and
  `basePricesCents` to the new close (`markets.ts:535-540`).
- **Day/year validation:** throws `RangeError` outside day 1..365 / yearIndex ≥ 0
  (`markets.ts:474-479`); invariants re-check `lastClose` shape
  (`engine/state/invariants.ts:1602-1611`).

## Caveat

Determinism is per-seed-stream arithmetic, `[source-verified]` only — runtime was
not re-probed this run (operator override), so no seed-1 path values are claimed.
