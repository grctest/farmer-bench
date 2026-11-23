# Stage 6 — Livestock price aliases

The suspected seam is that a caller could smuggle a price through a livestock sale alias and bypass the engine quote. The code disproves that suspicion: `PRODUCT_PRICE_ARGS` is a **denylist of price alias keys**, and its live caller rejects the sale when any of them is present. The cross-channel picture is still inconsistent — finished-good and cull-stock handlers silently ignore caller prices instead of rejecting them — but no caller price reaches cash on any of these paths.

## What works

- `PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:100-110`) lists eight price aliases (`price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`). Its only caller is `sellLivestockProduct` (`:147-168`), which scans `Object.keys(input)` and returns `INVALID_SALE` with the offending `field` and `reason: 'product price is catalog-controlled'` before resolving the product or any lot.
- Settlement uses catalog state, not arguments: `unitsPerPriceUnit`/`inventoryUnit` and the price come from `context.catalog.products` (`registry-livestock-sales.ts:169-219,690-691`), with a state-owned honey/egg grade multiplier reaching cash (`:224-230`). `recordSaleReputation` is called at `:673`, so the sale also moves buyer standing. [[lat.md/tool-domains#Registry groups]]
- `sell_product` normalizes product aliases (`productId`, `crop`, `product_id`) into `product` before calling that handler (`src/farmbench/tools/registry/markets.ts:1041-1047,1117-1124`), so an alias cannot dodge the denylist by renaming the product. Crop products are redirected with `redirect: ['sell_spot','settle_elevator']` (`markets.ts:1079-1104`), keeping the spot path as the authoritative crop sale.
- The cull-stock path also refuses caller marks: `sellLivestock` reads `priceCentsPerHead`/`priceCentsPerKg` only to report them as `ignoredArgs` (`src/farmbench/tools/livestock/registry-livestock.ts:1189-1202,1414-1416`); revenue uses `defaultCullPriceCentsPerHead` and `cullPriceCurve` (`:1203-1226,1316`). [[lat.md/agent-readiness#Small-ruminant sheep / lamb farmer]]

## What is broken or missing for an AI agent

- **F-07 — inconsistent rejection taxonomy.** `sell_product`'s finished-good branch ignores `FINISHED_GOOD_PRICE_ARGS` and returns an `ignoredArgs` list instead of rejecting (`src/farmbench/tools/registry/markets.ts:80-88,1048-1077`), and `sellLivestock` does the same (registry-livestock.ts:1194-1202). No mint occurs, but an agent cannot distinguish "ignored" from "accepted" without reading `data.ignoredArgs`; a single shared rejection would be safer and machine-checkable.
- The provider-facing `sell_product` fallback schema does not expose any price alias (verified in `input-schema-fallbacks.json`: `sell_product` keys contain `product`, `qty`, `quantity`, `weight`, but no `price*`), so the denylist is rarely exercised by a schema-conformant caller. `PRODUCT_PRICE_ARGS` is defensive depth, not the primary control. [[lat.md/tool-domains#Schema fallbacks]]
- `sell_forage` prices from `catalogPrice × testedRfv/100` with a clamp of 0.6–1.2 (`markets.ts:994-1010`). `testedRfv` is lot state, not a sale argument; it is outside this persona's path, but it is a second lot-value-derived quote an agent cannot reprice through `sell_spot`.

## How to fix

- Use one shared `SALE_PRICE_ARGS` denylist in `sell_spot`, `sellLivestockProduct`, the finished-good branch and `sellLivestock`, returning `INVALID_SALE` with `field`, `reason` and an enabling tool in every case.
- Reuse that denylist in a schema post-processor so generated `sell_*` schemas never advertise a price key (bundled with F-02).
- Document in `sell_product`'s description that ignored price arguments are a no-op, not a discount.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts:100-110,147-219,673,690-691`; `tools/livestock/registry-livestock.ts:1189-1202,1316,1414-1416`; `tools/registry/markets.ts:80-88,1041-1077,1079-1124,994-1010`; `input-schema-fallbacks.json` tool entry `sell_product`. Only live caller of `PRODUCT_PRICE_ARGS` is `registry-livestock-sales.ts:157`; no production path lets caller price reach cash. [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/compliance-trade#Food safety]]
