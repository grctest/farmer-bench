# Stage 7 — Caller-price rejection

A caller must not inject its own curve price. Current source is healthy: futures entry/mark and sale settlement are all engine-derived, and caller price aliases are rejected. The only defect is the generic fallback schema on sale tools.

## What works

- `buy_futures` accepts no price argument and calls `futuresQuoteCents` from market state (`src/farmbench/tools/registry/markets.ts:690-714`); its fallback schema has no price key (`src/farmbench/tools/input-schema-fallbacks.json`, key `tools.buy_futures`, parsed).
- `close_position` marks via `futuresMarkPriceCents` from the stored expiry (`registry/markets.ts:838-845`); MTM/expiry/liquidation use engine helpers (`src/farmbench/engine/market-system.ts:837-839,1035-1040,1081-1085`).
- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-103`) rejects caller marks on sales (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-144`), and `settledLotPriceCents` uses engine/lot inputs (`src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- `tools.sell_spot` in `src/farmbench/tools/input-schema-fallbacks.json` still lists `priceCents` despite the hard rejection; shared price keys are merged into all generated schemas (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). [[lat.md/tool-domains#Schema fallbacks]]
- No `priceSource` is returned on a successful curve read (there is no curve read), so the agent cannot distinguish engine carry from a caller-supplied number in any pre-trade view.

## How to fix

Regenerate the fallback JSON without price keys for engine-priced tools; keep the handler rejection and return `acceptedArgs`/`enablingTool` in the rejection; extend the caller-price rejection test to the new `get_futures_curve`/`roll_futures` tools.

## Evidence

- `src/farmbench/tools/registry/markets.ts:690-714,838-845`; `src/farmbench/engine/markets.ts:91-103`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`; `src/farmbench/engine/market-sale-paths.ts:101-153`.
- `src/farmbench/tools/input-schema-fallbacks.ts:424-425` and committed JSON keys `buy_futures`/`sell_spot` (parsed).
- Probe unavailable; source- and artifact-verified.
