# Stage 1 — Orientation

`get_market_prices`, `manage_markets` (`calendar`/`bid`), `get_market_standing`,
`get_options`, `get_profit_levers` (reads `*`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `marketsToolEntries` `src/farmbench/tools/registry/markets.ts`; `advancedSystemsToolEntries` `.../advanced-systems.ts`; `marketChannelsToolEntries` `.../market-channels.ts`; `infoEconomyToolEntries` `.../info-economy.ts`; `marketRhythmToolEntries` `.../market-rhythm.ts` |
| Reachable | Pass | source-verified | phase `*` for reads |
| Executed | Pass | source-verified | handlers project persisted market state |
| Effective | Pass | source-verified | prices come from `state.market.pricesCents`, not caller input (`marketPrice` in `src/farmbench/engine/markets.ts`) |
| Observable | Pass | source-verified | standing, contracts, positions |
| Settled/durable | Pass | source-verified | read-only |
| Repeatable | Pass | source-verified | pure |

## Trace

- Registration: `TOOL_REGISTRY` `src/farmbench/tools/registry.ts`.
- Engine: `createMarketSystem` `src/farmbench/engine/market-system.ts`;
  `advanceMarketRhythmNight` `src/farmbench/engine/market-rhythm.ts`.
- Persisted state: `state.market` (prices, contracts, futures, options).
- Observation: `buildObservation` `src/farmbench/engine/observe.ts`.
- Ledger/NAV: none for reads.
- Source symbol: `src/farmbench/engine/markets.ts#marketPrice`.

Stage verdict: **fully functional** (source-verified).
