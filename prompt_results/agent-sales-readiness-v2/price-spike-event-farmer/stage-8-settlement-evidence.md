# Stage 8 — Settlement and evidence

Gate: **Partially functional**.

Does a fixed-seed 365-day year show the bumped price actually landing in cash,
receivables, NAV or buyer standing, or is the event cosmetic?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot` / `place_limit_order` during a spike |
| Handler | `sellSpotLot` (`markets.ts:851-1048`) |
| Engine mutation | cash/receivables posted from `pricesCents` |
| Scheduler/Night caller | limit executor (`market-system.ts:1548`) |
| Persisted state | `spikeMultiplier`; `basePricesCents` unshocked |
| Observation/alert | `PRICE_SPIKE_CLOSE` (evening only) |
| Ledger/NAV settlement | real posting on sale |
| Source symbol | `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Evidence | source-verified (arithmetic) |

## Trace

If a sale occurs while the spike is active, the bumped `pricesCents` flows into
the settled price and real cash is posted (`markets.ts:942-1003`). So the event
is *not* cosmetic in principle. But given the one-tick duration and the
evening-only sale tool (stage 6), capture is rare, and no persistent close or
NAV mark retains the spike after expiry. The actual seed-42 cash effect was not
re-probed.
