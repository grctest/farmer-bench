# Stage 5 — Sale execution (weather–livestock sale logistics)

## Intent

`lat.md/tool-catalog.md` intends `sellLivestockProduct` to mutate inventory and settle revenue, with all sale arguments expressible by a native tool caller.

## Verified implementation

- `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:356`) is the single sale mutation, reached by `sell_product`/`sell_direct` and the `markets.ts:773` / `market-channels.ts:758` redirects. `source-verified`.
- Component/SCC pricing is applied once at settlement (`registry-livestock.ts:1369`); caller-supplied price aliases are filtered by `input-schema-fallbacks.ts#fallbackArgKeysFor` (`:881-896`, `REJECTED_PRICE_ARG_KEYS:257`). `source-verified`.
- Species, weight, channel and quantity args are exposed through generated schema keys merged with handler aliases (`input-schema-fallbacks.ts:655-697,881-896`). `source-verified`.

## Verdict

**Works.** Sales are real state mutations with settled cash and a single price authority.
