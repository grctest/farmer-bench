# Stage 4 — Close update

Gate: **Partially functional** (the prompt's premise is false).

Does `stepMarketPrices` apply the event bump to a new, persistent evening close?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; internal |
| Handler | `stepMarketPrices` (`markets.ts:498-572`) |
| Engine mutation | rewrites `pricesCents`, `basePricesCents`, `lastClose` (`markets.ts:566-571`) |
| Scheduler/Night caller | `market-system.ts:341-347` |
| Persisted state | `basePricesCents` is **unshocked** by design (`markets.ts:69-72`) |
| Observation/alert | `PRICE_SPIKE_CLOSE` only when `newClose` (`market-system.ts:348-352`, `394-412`) |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/markets.ts#stepMarketPrices` |
| Evidence | source-verified |

## Trace

`stepMarketPrices` has **no event awareness**: it computes the unshocked close
from the seasonal target and shocks (`markets.ts:535-565`). The spike is applied
afterwards in `market-system.ts:369-383` by multiplying `basePricesCents` into
`pricesCents`. That overlay is recomputed on every tick from the unshocked base,
and when the event expires `pricesCents` reverts to the base. So there is no
"new, persistent evening close" carrying the spike; there is a transient
per-tick overlay. See `findings-and-fixes.md#F04-2`.

**Correction (enhancement pass):** the overlay is *not* recomputed on every tick
and does *not* revert at expiry. `stepMarketPrices` returns early outside evening
(`markets.ts:511-514`), and with `spikeMultiplier` back to 1 the system keeps the
lingering `steppedMarket.pricesCents` (`market-system.ts:371-383`). The bumped
quote therefore survives from activation until the next evening close (morning
spike: through the afternoon; evening spike: through the night), while
`spikeMultiplier` already reads 1. This is corrected in `F04-2` (High -> Medium).
