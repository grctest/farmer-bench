# Stage 5 — Market system wiring

Gate: **Fully functional**.

Does `createMarketSystem` have a live nightly caller that steps prices every
day of the season?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; internal TickSystem |
| Handler | `createMarketSystem` (`market-system.ts:305-864`) |
| Engine mutation | calls `stepMarketPrices` each tick (`market-system.ts:341-347`) |
| Scheduler/Night caller | registered in `systems.ts:207`; runs every phase of the tick loop |
| Persisted state | `state.market` written back (`market-system.ts:390-393`) |
| Observation/alert | `PRICE_SPIKE_CLOSE` notice (`market-system.ts:394-412`) |
| Ledger/NAV settlement | night-only work (deliveries, futures, storage) in the same system (`market-system.ts:436-744`) |
| Source symbol | `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Evidence | source-verified |

## Trace

`stepMarketPrices` is invoked on every tick but only mutates on `evening`
(`markets.ts:511`), so the close advances once per simulated day across the
365-day horizon. The system is composed into the live tick pipeline
(`systems.ts:207`) with no placeholder. Night-only work (futures, storage
shrink, delivery misses) is gated on `clock.phase === 'night'`
(`market-system.ts:436`), which matches the documented ordering in
`lat.md/events-markets.md`.
