# Findings and fixes — lime

All findings **source-verified**; none runtime-probed. Overall: 0 Critical, 0 High, 4 Medium, 1 Low. No Critical or High finding is source-verified for lime.

## F-I2 [Medium] No hard upper bound on application rate

**Evidence (source-verified).** `createFertilizerWorkOrder` accepts any positive finite `rateLbPerAcre` (registry-work-orders.ts:940-948,967-985); over-application is priced only through extra inventory consumption and downstream penalties, not a published maximum.

**Fix (exact file/symbol).** Add a published per-product/per-crop maximum rate in the nutrient recommendation table and enforce it in `createFertilizerWorkOrder` with a specific `RATE_ABOVE_MAX` code.

**Regression scenarios.** Positive: a rate above the published ceiling is refused with the ceiling disclosed. Negative: a recommended rate dispatches normally.

## F-I4 [Low] Fallback schemas over-advertise ignored arguments

**Evidence (source-verified).** `input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer/lime orders; `hold_flowers` has no hand-written schema. Caller-supplied price keys are ignored by handlers.

**Fix (exact file/symbol).** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression scenarios.** Positive: provider schema rejects a caller `priceCents` override. Negative: a valid catalog `product` + integer `quantity` dispatches.

## F-I5 [Medium] Economic viability not established

**Evidence (source-verified).** Purchase price, application cost and the yield/quality channel are source-verified, but no fixed-seed season was run and no entity-level margin was computed. **Fix:** add a seeded 365-day scenario that books purchase, application and harvest and reports the input's marginal contribution. **Regression:** positive — margin reconciles to the ledger; negative — omitting the input yields the documented lower sufficiency/quality.

## F-L0 [Medium] `lime` is not the only catalog soil amendment; its unit is unresolved

**Evidence (source-verified).** `soil_amendment.json` lists five products (`lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment`), so the prompt premise that `lime` is the only amendment is stale. Its `base_price.unit` is `t` with an explicit note that the intended ton conversion is unresolved (soil_amendment.json:9-19).

**Fix (exact file/symbol).** Correct the design-doc/prompt premise to "one of five"; resolve and publish the ton conversion in `soil_amendment.json` and enforce it in `createLimeWorkOrder` (registry-work-order-lime.ts).

**Regression scenarios.** Positive: a 1 t/ac order debits the resolved price and lifts pH by the published curve. Negative: an unresolvable unit is rejected with a specific code.
