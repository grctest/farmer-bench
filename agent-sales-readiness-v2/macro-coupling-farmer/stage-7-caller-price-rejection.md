# Stage 7 — Caller-price rejection

Correctness requires that a provider cannot inject its own macro-adjusted price and mint cash. Current source holds on the settlement paths: sales, refuel and futures all derive prices from engine state, and explicit caller price aliases are rejected or ignored with an audit signal. The remaining defect is schema honesty, not settlement safety.

## What works

- `sell_spot` rejects any caller price alias from `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-103`) with `INVALID_SALE` / `CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-144`). The payable quote comes from `counterpartySalePriceCents` (`markets-tool-sell-spot.ts:150-160`; `src/farmbench/engine/market-system.ts:890-904`), itself engine state + buyer reputation.
- Lot settlement uses `settledLotPriceCents`, whose doc states neither the lot's settled value nor the market quote can be set by a sale caller (`src/farmbench/engine/market-sale-paths.ts:101-153`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `order_input` exposes no price argument (`src/farmbench/tools/registry/inputs.ts` handler surface; fallback keys at `input-schema-fallbacks.json` key `tools.order_input` contain no `price*` key), and the refuel quote is computed wholly from engine state (`src/farmbench/engine/machinery.ts:842-854`).
- `buy_futures`/`close_position` accept no price; their marks come from `futuresQuoteCents`/`futuresMarkPriceCents` (`src/farmbench/tools/registry/markets.ts:707-714,841-845`). [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- `tools.sell_spot` in `src/farmbench/tools/input-schema-fallbacks.json` still advertises `priceCents`, which the handler then rejects. Shared price keys are also merged into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:424-425`). A native tool caller following the published schema will get `INVALID_SALE` rather than a sale.
- `tools.get_input_market` advertises `unitPriceCents` although its handler ignores all args (`registry/markets.ts:1217`), and `tools.place_limit_order` advertises `priceCents` while that tool is notice-only. None of these return a `priceSource` or `ignoredArgs` marker on a successful read.

## How to fix

Regenerate `input-schema-fallbacks.json` so derived-price tools do not advertise price keys (or return a documented `ignoredArgs`/`priceSource:'engine'` success field), and add a registry assertion that every generated key is read or explicitly deny-listed. Keep the current hard rejection on `sell_spot` as defence. [[lat.md/tool-domains#Schema fallbacks]]

## Evidence

- `src/farmbench/engine/markets.ts:91-103`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:97-101,132-160`; `src/farmbench/engine/market-sale-paths.ts:101-153`.
- `src/farmbench/tools/input-schema-fallbacks.ts:424-425`; `src/farmbench/tools/input-schema-fallbacks.json` keys `sell_spot` (contains `priceCents`), `buy_futures` (no price key), `get_input_market` (contains `unitPriceCents`) — verified by parsing the committed JSON.
- No probe was runnable (EIO); rejection is source-verified with the live-caller chain above.
