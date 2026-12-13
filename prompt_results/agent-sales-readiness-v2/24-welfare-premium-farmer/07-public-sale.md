# Stage 7 - Public sale

Question: call `sellLivestockProduct`; confirm the engine-derived quote is used and caller prices rejected.

## Evidence chain

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`registry-livestock-sales.ts:477`) is the settlement function. It rejects any caller price key in `PRODUCT_PRICE_ARGS` with `INVALID_SALE` / "product price is catalog-controlled" (`:520-536`; set at `:191-202`). Quality/standing overrides (`scc`, `milkFatPct`, `honeyGrade`, `buyerStanding`, `premium`, ...) are echoed in `ignoredCallerArgs` (`:487-519`).
- Base price: `livestockProductBaseQuoteCents` (`registry-livestock-sales.ts:212-217`) reads the catalog `base_price` only; `settledLotPriceCents` then applies grade, bruise, moisture, don, refusal and docks (`market-sale-paths.ts:474-710`).
- Tool wiring: `sell_spot` product path (`src/farmbench/tools/registry/markets.ts:1047-1049`) and direct-channel path (`src/farmbench/tools/registry/market-channels.ts:1018`) call it. There is no standalone `sell_livestock_product` tool name; the prompt's function is reached through these two tools.
- Welfare stage: `settlementStageMultiplier` (`registry-livestock-sales.ts:1236-1241`) applies certification, welfare, honey gate and egg housing once to the settled unit price.

## What works

The quote is engine-derived from persisted lots and herd state; caller prices are refused, and caller quality claims are ignored and reported.

## What is broken or missing

- **No same-named tool.** An agent told to "call `sellLivestockProduct`" must discover that `sell_spot` (with `product`) or the direct-channel sale is the route; the tool description does not name the engine function, and the failure `UNKNOWN_ID` for a wrong product does not list valid product ids.
- The welfare multiplier is computed from herds matching the product's species mapping (`registry-livestock-sales.ts:1068-1085`); for a product sourced from several herds the head-weighted average lets a large healthy herd dilute a small low-welfare herd, and the response reports one blended multiplier.

## Agent impact

The sale is safe from caller-price minting, but the route and the blended welfare basis are not obvious.

## Fix

- Add `sellLivestockProduct` as an alias action or document the route in the `sell_spot` description.
- Return the per-herd welfare contributions behind the blended multiplier, and consider using the minimum score for the penalty band (as meat-chicken already uses the minimum processing score).

