# Stage 2 — Bid generation

Gate: **Fully functional as a read-only signal** (not an executable quote).

Does `cashBidCents` emit a seeded noisy bid tied to a real market close?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=bid` |
| Handler | `cashBidCents` (`market-rhythm.ts:141-164`) |
| Engine mutation | none |
| Scheduler/Night caller | tool-only |
| Persisted state | reads `state.market.pricesCents` or a supplied lot quote |
| Observation/alert | `bidCents`, `unit`, `bidBasis` |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#cashBidCents` |
| Evidence | source-verified |

## Trace

`current = basePriceCentsPerUnit ?? state.market.pricesCents[marketCropId]`
(`market-rhythm.ts:147-149`); `cadence = uniform(seed, 'markets.report',
state.clock.day, 'bid:<crop>', 0)` (`156-162`); result
`max(1, round(current * (0.98 + cadence * 0.04)))` (`163`). So the bid is the
real close ±2%, seeded. It is tied to the close, but it is never consumed by a
sale path (see stage 8).
