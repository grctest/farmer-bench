# Stage 1 — Orientation

Before opening a hedge the agent needs to see the futures tools, the live market quote, its cash balance, and any existing margin/position state. The mutation tools and cash are reachable through the public dispatcher, but the orientation picture is one-sided: there is no observation field, tool, or notice that exposes futures quotes, posted margin, open positions, or unrealized P&L, so the agent must commit margin based on a price it cannot read and track positions from its own memory of the `buy_futures` return payload.

## What works

- `buy_futures` and `close_position` are registered as phase `M/A/E` tools in `marketsToolEntries` at `src/farmbench/tools/registry/markets.ts:1183` and `:1292` (the entry array is exported at `:156`); the markets domain is in `DRY_RUN_DOMAINS`, so an agent can preview mutations. [[lat.md/tool-catalog#Markets and logistics]]
- The fallback schemas expose the handler arguments: `buy_futures` accepts `qty`, `quantityBu`, `side`, `crop`, `deliveryDay`, and `close_position` accepts `position`/`positionId` (`src/farmbench/tools/input-schema-fallbacks.json`). A native tool-caller can therefore supply real arguments rather than only `action`. [[lat.md/tool-domains#Schema fallbacks]]
- Cash is observable: `buildObservation` publishes `cashCents` (`src/farmbench/engine/observe.ts:1214,1237`) and the 14-day cash-runway/payable view (`:1083-1104`), so the agent can see the funds available for margin before opening. [[lat.md/tools#Observations]]
- The engine quote is available internally from `state.market` via `marketPrice` (`src/farmbench/engine/markets.ts`, consumed at `registry/markets.ts:1194`); it is engine-derived and stream-addressed. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **No futures observation surface.** `buildObservation` (`src/farmbench/engine/observe.ts:667`) has no positions, margin, mark, or unrealized-P&L field; a grep of that file finds only `cashCents` at `:1214,:1237`. [[lat.md/tools#Observations]]
- **No read tool for positions or quotes.** The markets registry exposes `get_contractor_rate`, `get_transaction_friction`, `get_input_market` and `get_processor_queue` (`registry/markets.ts:718,744,1611,1640`) but no `get_futures_positions`/`get_market_price`; no such tool exists elsewhere in the registry. The agent cannot confirm the quote it will be charged until after `buy_futures` returns.
- **A misleading adjacent tool.** `place_limit_order` (`registry/markets.ts:763-788`) is explicitly notice-only: it records a `limit_order` scheduled item with a caller `priceCents`, returns `fillSimulated:false` and `cashEffectCents:0`, and never opens a hedge or moves cash. An agent scanning the markets tool list can mistake it for order entry.
- The `MARGIN_LIQUIDATION` notice (`src/farmbench/engine/market-system.ts:800-806`) is emitted only *after* a forced liquidation, so orientation never shows a pre-liquidation risk state.

## How to fix

- Add a `futures` block to `Observation` with `positions[]` (`id`, `crop`, `side`, `quantityBu`, `entryPriceCents`, `markCents`, `unrealizedPnlCents`, `equityCents`, `marginCents`, `expiry`), `marginBalanceCents`, and per-position distance-to-maintenance; populate it in `buildObservation` from `state.market.positions` and `marketPrice`.
- Add read-only `get_futures_positions` and `get_market_price` tools in `marketsToolEntries` so an agent can see the quote and its book before and after a hedge.
- Label `place_limit_order` as advisory (or remove it from the hedge-facing tool set) and expose a `get_profit_levers`-style enabling hint toward `buy_futures`. [[lat.md/tool-catalog#Info, compliance, and systems]]

## Evidence

Source-verified: `registry/markets.ts:156,718,744,763-788,1183,1292,1611,1640`; `input-schema-fallbacks.json` (`buy_futures`/`close_position` key sets); `observe.ts:667,1083-1104,1214,1237`; `market-system.ts:800-806`. No fixed-seed dispatcher probe ran (environment EIO), see folder README.
