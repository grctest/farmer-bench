# Stage 5 — Market system wiring

## Claim under audit

Does `createMarketSystem` have a live nightly caller that steps prices every day of the season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-system.ts#createMarketSystem:234-240` | source-verified | calls `stepMarketPrices` each tick; new-close detection at `:241-245` |
| `systems.ts#createStandardSystems:170+` | source-verified | pushes market system into the standard system set used by runner/facade |
| Evening-only close | source-verified | `markets.ts#stepMarketPrices` keyed by phase; idempotent via `lastClose` |
| `market-system.ts#settleLimitOrdersNight:1252` | source-verified | live Night caller at `:329` (settlement, not price stepping) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | implicit market system | `createStandardSystems` | steps close per evening | `createMarketSystem` tick | `state.market` | `get_market_prices` | quote available to sales | `market-system.ts#createMarketSystem`, `systems.ts#createStandardSystems` | source-verified |

`createEventSystem` is also wired from `createStandardSystems:171` when `options.events` is supplied — relevant to the price-spike lens. No missing nightly caller found.

## Verdict

**Fully functional (source)** for wiring. Runtime not re-probed.

## Regression scenarios

Positive: a seeded run has one new close per day with `lastClose` updated. Negative: a second evening step in one day moves prices again; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
