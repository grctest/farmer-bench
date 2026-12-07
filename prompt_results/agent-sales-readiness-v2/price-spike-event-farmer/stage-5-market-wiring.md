# Stage 5 — Market wiring

Gate: **Fully functional** (the overlay reaches the sale path while active).

Does `createMarketSystem` carry the event-adjusted close onto the live sale
path?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; internal |
| Handler | `createMarketSystem` (`market-system.ts:305-864`) |
| Engine mutation | sets `pricesCents = basePrices × spikeMultiplier` while active (`market-system.ts:369-383`) |
| Scheduler/Night caller | system registered `systems.ts:207` |
| Persisted state | `market.pricesCents`, `spikeMultiplier` |
| Observation/alert | `PRICE_SPIKE_CLOSE` |
| Ledger/NAV settlement | via `sell_spot` / limit fills reading `pricesCents` |
| Source symbol | `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Evidence | source-verified |

## Trace

While the event window is active, `pricesCents` carries the multiplier and
`sell_spot` prices from `counterpartySalePriceCents` → `marketPrice` →
`pricesCents` (`market-system.ts:1321-1342`,
`markets-tool-sell-spot.ts:266-270`). Night limit fills use
`spotQuoteForLot`, which also reads `pricesCents` (`market-system.ts:1604-1608`).
So the wiring to the sale path exists during the window; the problem is the
window length (stage 6).
