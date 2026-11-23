# Stage 2 — Entry price

This stage is the named suspect seam: does `buy_futures` set the entry from spot regardless of expiry, or from an expiry-specific curve? The answer is unambiguous — the handler reads only the current spot via `marketPrice`, and the `deliveryDay` the agent supplies is written to the position but never used to price it. The entry is a real, cash-funded state mutation, so the plumbing works; the curve-aware price does not exist.

## What works

- `buy_futures` is registered once (`src/farmbench/tools/registry/markets.ts:1180-1188`, `order:63`, domain `markets`, phase `M/A/E`, action `buy_futures`) and validates crop, positive quantity, `side ∈ {long,short}`, funds for margin and a `deliveryDay` in 1..365 (`:1190-1238`). [[lat.md/tool-catalog#Markets and logistics]]
- A caller-supplied price is **not** accepted: the handler never parses a `price` argument, and the closed fallback schema for `buy_futures` lists `crop`, `qty`/`quantityBu`, `side`, `deliveryDay` but no price key (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.buy_futures`; loader at `input-schema-fallbacks.ts:7,11-13`). The engine quote is therefore authoritative (F-10).
- The 8% margin is a real cash mutation: `postLedgerEntry` debits `margin` and credits `cash`, and `state.finance.cashCents` is rebuilt from the ledger cash balance (`registry/markets.ts:1253-1277`); `FUTURES_INITIAL_MARGIN_RATE = 0.08` (`src/farmbench/engine/markets.ts:46`).
- The fallback schema also exposes `deliveryDay` and `quantityBu` (`input-schema-fallbacks.ts#toolArgSchema:524`, `fallbackArgKeysFor:345`), so a provider caller can express a deferred expiry in the tool call.

## What is broken or missing for an AI agent

- **The seam is live exactly as suspected (F-01).** `const entryPrice = marketPrice(market, marketCrop)` at `registry/markets.ts:1194`; `marketPrice` is `state.pricesCents[marketCrop(crop)] ?? 0` (`src/farmbench/engine/markets.ts:325-327`) — one scalar, no expiry. `entryPriceCents: entryPrice` is written at `registry/markets.ts:1250`, and `notionalCents = quantityBu * entryPrice` at `:1215`.
- **`deliveryDay` is decorative for price.** It is parsed at `:1227-1238`, written as `expiryDay` at `:1243`, and used only to choose `expiryYearIndex` at `:1244-1247`. No branch ever recomputes `entryPrice` from it.
- **The advertised hedge does not actually lock a delivery price.** The tool description says `side=short locks today's price for future delivery` (`:1187-1188`), but exit is marked at current spot (`close_position` at `:1313-1314`), so a short is a directional spot bet, not a locked forward sale (F-03).
- No expiry-aware fee is charged at entry: only the margin deposit is posted (`:1216-1226,1253-1269`); `CONTRACT_FEE_BANDS` does not apply (see Stage 5).

## How to fix

- Introduce `futuresQuote(market, crop, expiryDay, expiryYearIndex)` in `src/farmbench/engine/markets.ts` (a seeded term structure keyed by absolute day), and have `buy_futures` call it with the parsed `deliveryDay` instead of `marketPrice`. Persist the quote source on the position so entry is auditable.
- Reject entries whose `deliveryDay` is not in the published quote ladder, and return the available expiries in the rejection data so the agent can learn the curve.
- Update the tool description to say explicitly whether a short locks a delivery price or is a marked-to-market directional position, once `close_position` converges to expiry.

## Evidence

- Source-verified: `registry/markets.ts:1180-1188,1190-1238,1240-1285`; `markets.ts#marketPrice:325-327`, `#FuturesPosition:33-42`, `#FUTURES_INITIAL_MARGIN_RATE:46`; `input-schema-fallbacks.ts:7,11-13,345,524` and `input-schema-fallbacks.json tools.buy_futures`; `registry.ts:143`.
- Wiki links: [[lat.md/events-markets#Contracts and futures]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/catalog-domains#Products, markets, and finance]].
- One `--seed 1` probe completed 1460 ticks with no futures orders in the scripted driver; the entry-path conclusion is source-verified, not inferred from that probe.
