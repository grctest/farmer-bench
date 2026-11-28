# Findings and fixes — fertilizer-n

All findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. Overall: 0 Critical, 1 High, 3 Medium, 1 Low. Re-verification found **no finding resolved** by recent source changes; prior packs are **historical/committed-artifact**.

## F-I1 [High] Product expiry is a caller-supplied label with an override

**Evidence.** `isFertilizerProductExpired` (`nutrient-timing.ts` 340-356) computes `expired` from `expiredStock`/`expiryDay` inputs and `blocked = expired && expiredOverride !== true`. `createFertilizerWorkOrder` (`registry-work-orders.ts` 1040-1065) passes caller `expiredStock`/`expired_stock`/`expired`, `expiryDay`/`expiry_day` and `expiredOverride`/`expired_override` straight through. Persisted inventory lots are not consulted for an expiry stamp on this application path. A caller can assert freshness via `expiredOverride:true` and bypass the `EXPIRED_PRODUCT` block.

**Fix.** Add an engine-owned expiry field to `InventoryLotState` written by `placeInputOrder`/delivery (`engine/input-market.ts`); in `createFertilizerWorkOrder` derive expiry from the reserved lot(s) and remove or gate `expiredOverride` behind a paid, state-recorded action.

**Regression.** + an expired lot is refused with `EXPIRED_PRODUCT` naming the lot; - a fresh lot never fires the block; a second identical order cannot consume the same lot twice.

## F-I2 [Medium] No hard upper bound on application rate

**Evidence.** `createFertilizerWorkOrder` (`registry-work-orders.ts` 942-985) accepts any positive finite `rateLbPerAcre` (or a planned prescription); over-application is priced only through extra inventory consumption and downstream penalties, not a published maximum.

**Fix.** Add a published per-product/per-crop maximum rate to the nutrient recommendation table and enforce it in `createFertilizerWorkOrder` with a specific `RATE_ABOVE_MAX` code disclosing the ceiling.

**Regression.** + a rate above the published ceiling is refused with the ceiling; - a recommended rate dispatches normally.

## F-I3 [Medium] `nitrogenRetentionFactor` has no tool-level binding

**Evidence.** `fertilizerNutrientApplication` (`fertilizer.ts` 32-67) accepts `nitrogenRetentionFactor = 1`; the live completion (`crop-operations.ts` 261-265) passes only three arguments, and split/incorporation efficacy is applied separately (`crop-operations.ts` 248-275). The parameter is therefore neutral in the live path but remains an ungated engine knob that any new caller could set to 1 to bypass efficacy.

**Fix.** Make retention a state-derived argument from `splitNitrogenEfficacy`/`ureaIncorporationEfficacy` in `applyFieldOperationCompletion` and remove the caller-facing default.

**Regression.** + unincorporated urea reduces N delivered exactly by the published efficacy; - incorporated applicator keeps factor 1.

## F-I4 [Low] Fallback schemas over-advertise ignored arguments

**Evidence.** `input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer orders; `hold_flowers` has no hand-written schema (cross-domain drift). Caller-supplied price keys are ignored by handlers, which is correct, but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression.** + provider schema rejects a caller `priceCents` override; - a valid catalog `product` + integer `quantity` dispatches.

## F-I5 [Medium] Economic viability not established

**Evidence.** Purchase price (`input-market.ts`), application cost (`registry-work-orders.ts`) and the yield/quality channel (`crop-operations.ts`, `yield.ts`) are source-verified, but no fixed-seed season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application and harvest and reporting the input's marginal contribution.

**Regression.** + margin reconciles to the ledger; - omitting N yields the documented lower sufficiency/quality.

## Re-verification / now-fixed items

- **None fixed.** All five findings remain present on current source.
- Confirmed-positive (not fixes): catalog identity/price/units are state-derived (`products.ts`/`input-market.ts`); split-N and urea-incorporation efficacy are applied from state at completion (`crop-operations.ts` 248-275); promoted lot/ledger idempotency exists in `input-market.ts` (e.g., duplicate delivery-lot guard at lines 999-1004).
