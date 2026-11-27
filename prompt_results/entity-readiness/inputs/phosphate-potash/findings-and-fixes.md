# Findings and fixes — fertilizer-p2o5 / fertilizer-k2o

All findings **source-verified**; none runtime-probed. Overall: 0 Critical, 1 High, 3 Medium, 1 Low.

## F-I1 [High] Product expiry is a caller-supplied label with an override

**Evidence (source-verified).** `isFertilizerProductExpired` (nutrient-timing.ts:340-353) derives `expired` from `expiredStock`/`expiryDay` work-order args, and `expiredOverride:true` clears the block. `createFertilizerWorkOrder` passes these caller values (registry-work-orders.ts:1036-1065). Persisted inventory lots are not consulted for an expiry stamp.

**Fix (exact file/symbol).** Add an engine-owned expiry field to `InventoryLotState` written by `placeInputOrder`/delivery; in `createFertilizerWorkOrder` derive expiry from the reserved lot(s) and remove or gate `expiredOverride` behind a paid, state-recorded action.

**Regression scenarios.** Positive: an expired lot is refused with `EXPIRED_PRODUCT` naming the lot. Negative: a fresh lot never fires the block; a second identical order cannot consume the same lot twice.

## F-I2 [Medium] No hard upper bound on application rate

**Evidence (source-verified).** `createFertilizerWorkOrder` accepts any positive finite `rateLbPerAcre` (registry-work-orders.ts:940-948,967-985); over-application is priced only through extra inventory consumption and downstream penalties, not a published maximum.

**Fix (exact file/symbol).** Add a published per-product/per-crop maximum rate in the nutrient recommendation table and enforce it in `createFertilizerWorkOrder` with a specific `RATE_ABOVE_MAX` code.

**Regression scenarios.** Positive: a rate above the published ceiling is refused with the ceiling disclosed. Negative: a recommended rate dispatches normally.

## F-I3 [Medium] `nitrogenRetentionFactor` has no tool-level binding

**Evidence (source-verified).** `fertilizerNutrientApplication` accepts `nitrogenRetentionFactor = 1` (fertilizer.ts:32-61) and the live completion passes only three arguments (crop-operations.ts:259-262). The efficacy factors are applied separately in `applyFieldOperationCompletion` (:251-268), so the parameter is currently neutral rather than exploitable, but it is an ungated engine knob.

**Fix (exact file/symbol).** Make retention a state-derived argument from the live split/incorporation efficacy in `applyFieldOperationCompletion` and remove the caller-facing default.

**Regression scenarios.** Positive: unincorporated urea reduces N delivered exactly by the published efficacy. Negative: incorporated applicator keeps factor 1.

## F-I4 [Low] Fallback schemas over-advertise ignored arguments

**Evidence (source-verified).** `input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer/lime orders; `hold_flowers` has no hand-written schema. Caller-supplied price keys are ignored by handlers.

**Fix (exact file/symbol).** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression scenarios.** Positive: provider schema rejects a caller `priceCents` override. Negative: a valid catalog `product` + integer `quantity` dispatches.

## F-I5 [Medium] Economic viability not established

**Evidence (source-verified).** Purchase price, application cost and the yield/quality channel are source-verified, but no fixed-seed season was run and no entity-level margin was computed. **Fix:** add a seeded 365-day scenario that books purchase, application and harvest and reports the input's marginal contribution. **Regression:** positive — margin reconciles to the ledger; negative — omitting the input yields the documented lower sufficiency/quality.
