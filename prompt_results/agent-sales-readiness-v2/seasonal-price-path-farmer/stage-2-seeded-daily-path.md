# Stage 2 - Seeded daily path

Question: does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed across repeated runs?

## Verdict

Fully functional. The step is a pure function of persisted state plus seed/day/phase/year, uses the stateless seeded RNG, and is idempotent within a day.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Evening-only step | `markets.ts#stepMarketPrices` (574-590): returns state unless `phase === 'evening'` | source-verified | Pass |
| Same-day idempotency | `lastClose` guard (588-590) | source-verified | Pass |
| Seeded common shock | `normal(seed, 'markets', day, rngPhaseCoordinate(yearIndex,'evening','market','crop-index'), 0, 0, COMMON_DAILY_VOLATILITY)` (593-601) | source-verified | Pass |
| Seeded per-crop shock | `normal(..., 'crop', crop, ...)` (623-631) | source-verified | Pass |
| Stateless RNG | `core/rng.ts#uniform` is a pure hash of seed/stream/day/phase/index | source-verified | Pass |
| Mean reversion | `DAILY_MEAN_REVERSION` 0.12; `deviation = 0.88 * priorDeviation + shocks` (632-633) | source-verified | Pass |
| Log-normal shape | `target * exp(deviation - stationaryVariance/2)` (634-640) | source-verified | Pass |
| Positive prices | `Math.max(1, Math.round(...))` (637-640) | source-verified | Pass |
| Persisted result | Writes `pricesCents`, `basePricesCents`, `lastClose` (642-647) | source-verified | Pass |
| Deterministic across runs | No wall clock, no mutable RNG state; same seed/day/phase -> same draw | source-verified | Pass (a runtime replay is not re-probed) |

## Trace

Each evening close draws one common shock and one crop shock from the isolated `markets` stream, addressed by year, phase, entity and id, so two runs with the same seed produce identical draws and a changed crop cannot perturb another. The deviation around the seasonal target follows an AR(1) with 0.12 mean reversion, and the price is the target times the exponentiated deviation with a variance correction. A `lastClose` stamp makes a repeat call a no-op, so replaying the phase cannot compound the path.

## Findings

None at this stage.
