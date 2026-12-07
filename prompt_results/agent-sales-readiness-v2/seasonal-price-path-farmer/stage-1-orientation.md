# Stage 1 — Orientation

Gate: **Fully functional** (minor observability gap noted).

Does a price-observation tool expose the seeded price path and current evening
close before any sale?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `get_market_prices` (`observe.ts:884-897`), phase `*` |
| Registration/availability | observe domain tool entry, always available |
| Handler | returns `state.market ?? createMarketState()` (`observe.ts:892-896`) |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state | full `MarketState`: `pricesCents`, `priceProfiles`, `lastClose`, `basePricesCents`, `spikeMultiplier`, `priceProvenance`, `closeHistory` (`markets.ts:61-75`) |
| Observation/alert | the whole market object is the payload |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/tools/registry/observe.ts#get_market_prices` |
| Evidence | source-verified |

## Trace

The agent can read the current close (`pricesCents` + `lastClose`) and the
seasonal profile (each profile carries `preHarvestPeakDay` and
`harvestPeakDay`, `markets.ts:39-51`) at any phase before selling. That is
enough to orient on the seeded path and the pulse days.

Gap (Low): no field reports the *current* seasonal factor or days-to-next-peak;
the agent must recompute it from `priceProfiles` and the clock. See
`findings-and-fixes.md#F01-3`.
