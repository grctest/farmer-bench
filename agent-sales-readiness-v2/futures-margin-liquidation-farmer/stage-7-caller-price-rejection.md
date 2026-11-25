# Stage 7 — Caller-price rejection

A caller must not be able to choose its futures entry or mark. Current source derives every price from engine state; the only contract mismatch is the generic fallback schema advertising price aliases on sale tools.

## What works

- `buy_futures` parses no price argument; entry comes from `futuresQuoteCents(market, crop, deliveryDay, …)` (`src/farmbench/tools/registry/markets.ts:690-714`) and its fallback schema has no price key (`src/farmbench/tools/input-schema-fallbacks.json`, key `tools.buy_futures`, verified by parsing).
- `close_position` marks with `futuresMarkPriceCents` from the stored expiry (`registry/markets.ts:838-845`); no caller mark is accepted. Liquidation and expiry also use `marketPrice`/`futuresMarkPriceCents` (`src/farmbench/engine/market-system.ts:837-839,1081-1085`).
- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-103`) rejects caller price aliases on sales (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-144`), and lot settlement uses engine/lot values (`src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- `src/farmbench/tools/input-schema-fallbacks.json` key `tools.sell_spot` still lists `priceCents`, which the handler rejects; shared price keys are merged into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). For a hedging agent this is the natural "set my entry/mark" temptation and produces an opaque rejection. [[lat.md/tool-domains#Schema fallbacks]]
- The rejection does not return `enablingTool` or accepted fields, slowing recovery.

## How to fix

Regenerate the fallback JSON without price keys for engine-priced tools; keep the hard rejection and add `acceptedArgs`/`enablingTool:'sell_spot'` to the rejection payload; extend the caller-price rejection test to any new futures read/roll tools.

## Evidence

- `src/farmbench/tools/registry/markets.ts:690-714,838-845`; `src/farmbench/engine/market-system.ts:837-839,1081-1085`; `src/farmbench/engine/markets.ts:91-103`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`; `src/farmbench/engine/market-sale-paths.ts:101-153`.
- `src/farmbench/tools/input-schema-fallbacks.ts:424-425` and committed JSON keys `buy_futures` (no price), `sell_spot` (has `priceCents`) — parsed.
- Probe unavailable; source- and artifact-verified.
