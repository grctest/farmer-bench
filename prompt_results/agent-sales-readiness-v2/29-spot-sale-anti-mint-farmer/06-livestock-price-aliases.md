# Stage 6 - Livestock price aliases

Question: inspect `PRODUCT_PRICE_ARGS`; can a caller smuggle a price through a livestock sale alias and bypass the quote?

## Evidence chain

- `PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:191-202`) covers `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`, `pricePerHead`, `priceCentsPerHead`.
- `sellLivestockProduct` (`registry-livestock-sales.ts:477`) scans the input for any of those keys and returns `INVALID_SALE` with `field` and `reason: 'product price is catalog-controlled'` (`:520-536`) before resolving the product or lot.
- Other quality/standing aliases (`scc`, `milkFatPct`, `honeyGrade`, `buyerStanding`, `premium`, `premiumPath`, `netPriceMultiplier`, ...) are collected into `ignoredCallerArgs` and echoed, not used (`:487-519`).
- The base price is `livestockProductBaseQuoteCents` from the catalog only (`:212-217`), then `settledLotPriceCents` applies grade/dock/refusal (`market-sale-paths.ts:474-710`).
- The schema fallback merges `PRODUCT_PRICE_ARGS` into accepted extra args (`tools/input-schema-fallbacks.ts:9, 773`), so the handler sees and rejects them rather than the dispatcher silently dropping them.

## What works

No price alias reaches settlement: the handler rejects all of them, including per-head and per-kg forms, and the catalog quote is the only base. Unit conversion for oilseed lots is handled at settlement, not by the caller.

## What is broken or missing

- The rejection lists one field at a time (`field: callerPriceArg`) rather than all supplied aliases; an agent must fix them one call at a time.
- There is no `enablingTool` in the rejection data.
- Since the schema admits the aliases as extra args, the error is a runtime rejection rather than a schema constraint; a stricter schema would prevent the call.

## Agent impact

Safe from price smuggling, but noisy to correct.

## Fix

List all supplied price aliases in the rejection and add guidance (`omit price fields; the catalog quote is authoritative`).
