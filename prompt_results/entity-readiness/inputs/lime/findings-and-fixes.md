# Findings and fixes — lime

All findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. Overall: 0 Critical, 0 High, 2 Medium, 1 Low. Re-verification found **no finding resolved** by a recent source change; two stale findings were removed as inapplicable. Prior packs are **historical/committed-artifact**.

## F-L0 [Medium] "Only catalog soil amendment" premise is stale; lime's unit is unresolved

**Evidence.** `soil_amendment.json` lists five products (`lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment`), so the prompt's premise ("lime is the only catalog soil amendment") is false in current source. `soil_amendment.json#lime` publishes `base_price.amount_cents = 3500`, `unit = 't'` with the note "The source writes t; its intended ton conversion is unresolved", provenance `estimate/low`.

**Fix.** Correct the design-doc/prompt premise to "one of five" (`lat.md/catalog-domains.md`, prompt seed); resolve and publish the ton conversion in `soil_amendment.json` and enforce it in `createLimeWorkOrder` (`tools/registry-work-order-lime.ts`).

**Regression.** + a 1 t/ac order debits the resolved price and lifts pH by the published curve; - an unresolvable unit is rejected with a specific code.

## F-I5 [Medium] Economic viability not established

**Evidence.** Purchase price (`input-market.ts`), application cost (`registry-work-order-lime.ts`) and the pH -> `phQualityFactor` -> yield channel (`soil.ts` 690-697, `yield.ts`) are source-verified, but no fixed-seed season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application (including incorporation lag) and harvest; report lime's marginal contribution.

**Regression.** + margin reconciles to the ledger; - omitting lime yields the documented lower pH-based quality factor.

## F-I4 [Low] Fallback schemas over-advertise ignored arguments

**Evidence.** `input-schema-fallbacks.json#tools.order_input` lists generic properties not consumed for lime orders; caller price keys are ignored by handlers (correct) but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts`; mark ignored keys read-only in the fallback table.

**Regression.** + provider schema rejects a caller `priceCents` override; - valid catalog product + integer quantity dispatches.

## Re-verification / removed (not fixed) items

- **Removed F-I2 (no hard upper bound on rate):** inapplicable to lime. `createLimeWorkOrder` (`registry-work-order-lime.ts` 57-60) rejects `tonsPerAcre <= 0` or `> 10`; the stale pack copied `createFertilizerWorkOrder`'s missing ceiling. This is a misapplied finding, not a source fix.
- **Removed F-I1 (expiry caller label):** inapplicable — lime is a soil amendment, not a fertilizer product; `isFertilizerProductExpired` is never called on the lime path.
- **None fixed.** The three findings above remain present on current source.
- Confirmed-positive (not fixes): pH response is state-derived with a live incorporation lag — surface pass credits ~30% now (`registry-work-order-lime.ts` 181-182, `crop-operations.ts` 435-438) and a later tillage pass takes full credit (`crop-operations.ts` 1468+); no caller can supply a free pH label.
