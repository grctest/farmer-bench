# Stage 2: Seeded daily path

## Claim under audit

Does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `stepMarketPrices` | source-verified | `markets.ts:460-534` — evening-only, idempotent by `lastClose`; common shock + per-crop shock with `DAILY_MEAN_REVERSION=0.12`; writes `pricesCents`, `basePricesCents=next`, `lastClose`. |
| `rngPhaseCoordinate`/`uniform` | source-verified | stream-addressed draws keyed by seed, year, day, phase and crop (`markets.ts:479-526`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Seeded path | no tool input | phase `evening` only in system | `stepMarketPrices` in `createMarketSystem.run` | markets Night tick (`market-system.ts:234-240`) | `state.market` survives tick; `runTick` invariants | `get_market_prices` reads the close | sale quotes consume `marketPrice` | `markets.ts#stepMarketPrices`, `market-system.ts#createMarketSystem` | source-verified |

## Verdict

**Fully functional (source).** Determinism follows from stream-addressed draws and idempotent close; repeated-run equality was not runtime-probed.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: the same seed twice yields the same close sequence (assert by source-derived determinism; runtime not probed). Negative: a non-evening phase leaves prices unchanged (`markets.ts:473`).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
