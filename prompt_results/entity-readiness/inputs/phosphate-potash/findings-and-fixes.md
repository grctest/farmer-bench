# Findings and fixes — fertilizer-p2o5 / fertilizer-k2o

All findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. Overall: 0 Critical, 1 High, 2 Medium, 1 Low. Re-verification found **no finding resolved** by recent source changes; prior packs are **historical/committed-artifact**.

## F-I1 [High] Product expiry is a caller-supplied label with an override

**Evidence.** `isFertilizerProductExpired` (`nutrient-timing.ts` 340-356) computes `expired` from caller `expiredStock`/`expiryDay` and clears the block when `expiredOverride === true`. `createFertilizerWorkOrder` (`registry-work-orders.ts` 1040-1065) passes these caller values straight through; persisted inventory lots are not consulted for expiry on this application path.

**Fix.** Add an engine-owned expiry field to `InventoryLotState` written by `placeInputOrder`/delivery; derive expiry from reserved lots in `createFertilizerWorkOrder`; gate or remove `expiredOverride`.

**Regression.** + an expired lot is refused with `EXPIRED_PRODUCT` naming the lot; - a fresh lot never fires the block and cannot be consumed twice.

## F-I2 [Medium] No hard upper bound on application rate

**Evidence.** `createFertilizerWorkOrder` (`registry-work-orders.ts` 942-985) accepts any positive finite rate (or a planned prescription); over-application is priced only through extra inventory and downstream penalties, not a published maximum.

**Fix.** Add a published per-product/per-crop maximum rate and enforce it with a specific `RATE_ABOVE_MAX` code.

**Regression.** + a rate above the ceiling is refused with the ceiling; - a recommended rate dispatches normally.

## F-I5 [Medium] Economic viability not established

**Evidence.** Purchase price, application cost, P/K runoff loss and the yield channel are source-verified, but no fixed-seed season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application, runoff loss and harvest; report marginal contribution.

**Regression.** + margin reconciles to the ledger; - omitting P/K yields the documented lower sufficiency/quality.

## F-I4 [Low] Fallback schemas over-advertise ignored arguments

**Evidence.** `input-schema-fallbacks.json#tools.order_input` lists generic properties not consumed for fertilizer orders; caller price keys are ignored by handlers (correct) but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts`; mark ignored keys read-only in the fallback table.

**Regression.** + provider rejects a caller `priceCents` override; - valid catalog product + integer quantity dispatches.

## Re-verification / now-fixed items

- **Removed (not applicable), not a source fix:** the stale `F-I3` (`nitrogenRetentionFactor` ungated) was copied from the nitrogen pack. `fertilizerNutrientApplication` (`fertilizer.ts` 59-66) ignores the retention factor for phosphorus and potassium, so no P/K finding arises.
- **None fixed.** All four findings above remain source-verified.
- Confirmed-positive (not fixes): catalog price/unit state-derived; P/K conversion via `p2o5KgHaToElementalPKgHa`/`k2oKgHaToElementalKKgHa`; `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA=12`/`POTASSIUM_RUNOFF_THRESHOLD_KGHA=90` (`soil.ts` 1240-1242) live through `phosphorusPotassiumRunoffKgHa` (1251-1282) called by `agronomy-field-weather.ts` 302.
