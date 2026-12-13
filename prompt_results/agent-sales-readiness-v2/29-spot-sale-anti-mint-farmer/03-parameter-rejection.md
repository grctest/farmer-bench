# Stage 3 - Parameter rejection

Question: does the sale schema strip or reject a caller `priceCents` or quote field, with an error naming the enabling tool?

## Evidence chain

- The `sell_spot` handler collects attempted price fields with `attemptedSpotPriceArgs` (`markets-tool-sell-spot.ts:100-104`) from `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221-236`: priceCents, price, price_cents, priceCentsPerUnit, price_per_unit, salePriceCents, valueCents, value_cents, lotValueCents, premiumCents, premiumCentsPerUnit, underlyingPriceCents, markCents, markValueCents).
- Any supplied field returns `INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'`, `ignoredArgs`, `field` and reason `spot price is engine-controlled` (`markets-tool-sell-spot.ts:250-261`).
- Additional caller override args (`destination`, `buyer`, `deliveryDay`, ...) are only echoed as ignored (`markets-tool-sell-spot.ts:106-121, 850-856`); the destination is engine-ranked (`:311-325`).
- Livestock aliases are rejected separately by `PRODUCT_PRICE_ARGS` in `sellLivestockProduct` (stage 6).

## What works

A caller price field does not reach settlement on `sell_spot`: it is explicitly rejected before quantity parsing and any quoting, and the rejection lists every supplied field. The same pattern covers livestock products.

## What is broken or missing

- **The rejection does not name an enabling tool.** The prompt's contract asks for an error naming the enabling tool; the response has `rejectionCode`/`field` but no `enablingTool` (there is no tool to fix a price mark - the fix is to omit the field - but the contract is unmet).
- The rejection runs after the buyer-standing and lien gates (`:216-249`), so a caller with both a blacklisted buyer and a price arg sees the standing error first and never learns the price field was rejected.
- Some non-spot outlets *accept* caller price-like inputs in bounded form: `settle_specialty_contract` honours a clamped `discountCents` (up to 40 c/unit) and `settle_negotiated_sale` settles a session price inside the 0.5x-2x engine-mark band (`src/farmbench/engine/negotiation.ts:111-127`). Those are bounded and state-persisted, but they are caller-influenced prices on sale paths.

## Agent impact

The agent cannot mint through spot, but should know the specialty and negotiation outlets have bounded caller influence and that error ordering can hide the price rejection.

## Fix

- Add `enablingTool: null`/`omitPriceFields` guidance to the rejection payload and move the price check before the standing gates.
- Document the bounded discount/negotiation bands in the anti-mint summary.
