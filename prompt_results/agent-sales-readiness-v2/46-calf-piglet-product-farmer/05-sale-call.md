# Stage 5 - Sale call

**Question:** call `sellLivestockProduct` through the dispatcher; is the engine-derived quote authoritative and is a caller-supplied price rejected?

## What the docs say

- [[tools#Dispatcher sessions]]: the registry declares tools, the dispatcher admits a call, and a handler returns a replacement state that is committed only after validation.
- [[tool-domains#Result codes]]: handler rejections are stable codes, not harness faults.
- [[tool-domains#Schema fallbacks]]: provider schemas are closed; declared-but-unread arguments must be honoured, echoed or rejected ([[tool-domains#Ignored argument policy]]).

## What the code does

Route: `sell_product` (`src/farmbench/tools/registry/markets.ts:909-1125`) -> `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:476`). A second outlet, `sell_direct`, reuses the same handler for livestock products (`src/farmbench/tools/registry/market-channels.ts:1021`).

- **Caller price refused:** any key in `PRODUCT_PRICE_ARGS` (`price`, `priceCents`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `pricePerHead`, ...; `:206-217`) returns `INVALID_SALE` with `{field, reason: 'product price is catalog-controlled'}` before any state change (`:518-530`). The provider schema also strips these keys (`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`, `#PRICE_ARGS_USED_BY_TOOL`).
- **Engine quote authoritative:** `livestockProductBaseQuoteCents` reads the catalog `base_price`, and `settledLotPriceCents` applies lot grade plus the state-derived stages (welfare, certification, honey standing, egg shell/housing) at `:649-683`, `:1226-1245`.
- **Product aliases:** `sell_product` normalizes `product`/`productId`/`crop`/`product_id` before invoking (`src/farmbench/tools/registry/markets.ts:915-920`).
- **Kind gate:** a product whose catalog category is not `livestock` returns `UNKNOWN_ID` (`:531-536`); a mapped-but-unknown product returns `INVALID_SALE` (`:537-546`).
- **Quantity:** `qty`/`quantity` must be a positive safe integer and no more than the matching-unit inventory (`:631-645`).

## Assessment

**Works:** the sale is engine-priced; caller prices, grades and quality stamps are refused or echoed as ignored (`:487-516`); the handler returns a replacement state and the dispatcher commits it. A second call with a different price cannot change settlement.

**Broken or missing for an AI agent:**
- On a weaned lot the declared `head`/`headCount` are ignored (reported only in `ignoredArgs`, `:1347-1356`, `:1541-1543`) - the agent may believe it sold head when it sold inventory units.
- `channel` is honoured only for `honey_extracted`; for piglet/beef-calf it is silently dropped (`:606-611`), not echoed in `ignoredCallerArgs`.
- `product: 'manure'` (a catalog livestock product) returns `INVALID_SALE` rather than redirecting to the bulk-manure outlet `sell_bulk_lot` (`src/farmbench/tools/registry/manure.ts`).
- The tool is hidden without a livestock domain (see stage 6 / F6).

**Fix:** echo `channel` (and any other conditional argument) in `ignoredArgs` when unused, add a redirect for `manure` to `sell_bulk_lot`, and reject `head` on weaned lots with an explicit message instead of a bare ignored-args list.
