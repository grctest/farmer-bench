# Stage 5 — Market wiring

## Claim under audit

Does `createMarketSystem` carry the event-adjusted close onto the live sale path?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-system.ts:225-233` | source-verified | filters active `price_spike` events and checks `isEventActive` |
| `market-system.ts:264-280` | source-verified | sets `marketAfterEvent` with bumped prices, assigned to `next.market` |
| `systems.ts#createStandardSystems:170-172` | source-verified | event system + market system both in standard set |
| `markets.ts#marketPrice` | source-verified | reads `state.market` at sale |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | event + market systems | `createStandardSystems` | event-adjusted close in `next.market` | tick | `state.market` | `get_market_prices` | bumped quote at sale | `market-system.ts:225-280` | source-verified |

The suspected missing event→market wiring is **resolved** — both systems are present in the standard set and the market system reads active spikes directly. No new finding.

## Verdict

**Fully functional (source)** for wiring. Runtime not re-probed.

## Regression scenarios

Positive: with a rolled spike the market close exceeds the baseline close. Negative: a spike never reaches market state; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
