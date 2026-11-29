# Findings and fixes — fertilizer-p2o5 / fertilizer-k2o

All active findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. 0 Critical, 1 High, 2 Medium, 1 Low active. Prior packs are **historical/committed-artifact**.
## F-I1 [High] product expiry is a caller-supplied label with an override

**Evidence (source-verified).** `isFertilizerProductExpired` (`nutrient-timing.ts` 340-356) computes `expired` from `expiredStock`/`expiryDay` inputs and `blocked = expired && expiredOverride !== true`. `createFertilizerWorkOrder` (`registry-work-orders.ts` 1041-1065) forwards caller `expiredStock`/`expired_stock`/`expired`, `expiryDay`/`expiry_day` and `expiredOverride`/`expired_override` straight through; persisted inventory lots are not consulted on this application path. A caller can assert `expiredOverride:true` and bypass `EXPIRED_PRODUCT`.

**Fix.** Add an engine-owned expiry field to `InventoryLotState` written by `placeInputOrder`/delivery; derive expiry from reserved lots in `createFertilizerWorkOrder`; gate or remove `expiredOverride`.

**Regression.** + an expired lot is refused with `EXPIRED_PRODUCT` naming the lot; − a fresh lot never fires the block and cannot be consumed twice.

## F-I2 [Medium] no hard upper bound on application rate

**Evidence (source-verified).** `createFertilizerWorkOrder` (`registry-work-orders.ts` 942-985) accepts any positive finite `rateLbPerAcre` (or a planned prescription); over-application is priced only through extra inventory consumption and downstream penalties, with no published maximum.

**Fix.** Add a published per-product/per-crop maximum rate to the recommendation table and enforce it with a specific `RATE_ABOVE_MAX` code disclosing the ceiling.

**Regression.** + a rate above the ceiling is refused with the ceiling; − a recommended rate dispatches normally.

## F-I4 [Low] fallback schemas over-advertise ignored arguments

**Evidence (source-verified).** `tools/input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer orders; caller price keys are ignored by handlers (correct), but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression.** + provider schema rejects a caller `priceCents` override; − a valid catalog `product` + integer `quantity` dispatches.

## F-I5 [Medium] economic viability not established

**Evidence (source-verified).** Purchase price, application cost and the yield/quality channel are source-verified, but no fixed-seed 365-day season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application and harvest and report the input's marginal contribution.

**Regression.** + margin reconciles to the ledger; − omitting the input yields the documented lower sufficiency/quality.

## Re-verification / now-fixed items

- **F-I3 — REMOVED (inapplicable, not a source fix):** removed as inapplicable. `fertilizerNutrientApplication` ignores `nitrogenRetentionFactor` for phosphorus and potassium (`fertilizer.ts` 59-66), so no P/K finding arises; this is not a source fix.

- **Still present:** F-I1, F-I2, F-I4, F-I5.
- No source, test, config, catalog or `lat.md/` file was modified during this audit.
