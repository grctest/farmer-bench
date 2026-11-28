# Stage 2 — Seeded daily path

## Claim under audit

Does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed across repeated runs?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts#stepMarketPrices:460-535` | source-verified | log-deviation OU: prior × (1−`DAILY_MEAN_REVERSION`) + common + crop shock; seeded via `uniform`/stream |
| `markets.ts:486-491` | source-verified | innovation/common/crop variance from published literals (S1-01) |
| Idempotency | source-verified | `lastClose` gates one close per day/year (`:241-245` in market-system) |
| Live caller | source-verified | `market-system.ts#createMarketSystem:234-240` calls on evening phase |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | evening close (implicit) | market system in `createStandardSystems` | writes `state.market.pricesCents`, `lastClose`, `basePricesCents` | `createMarketSystem` evening | deterministic under fixed seed | `get_market_prices` | quote source for sales | `markets.ts#stepMarketPrices` | source-verified |

Determinism is source-verified by stream-addressed RNG (`uniform(seed, ...)`); the constants driving variance/mean reversion remain literals (S1-01). No runtime replay probe was run.

## Verdict

**Fully functional (source)** for deterministic mean-reverting path. Runtime not re-probed.

## Regression scenarios

Positive: two `--seed 1` runs produce identical close sequences. Negative: the same seed produces different closes; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
