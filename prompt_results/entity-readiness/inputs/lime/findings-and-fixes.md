# Findings and fixes — lime

All active findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. 0 Critical, 0 High, 2 Medium, 1 Low active. Prior packs are **historical/committed-artifact**.
## F-L0 [Medium] "only catalog soil amendment" premise is stale; lime unit unresolved

**Evidence (source-verified).** `soil_amendment.json` lists five products (`lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment`), so the prompt premise is false in current source. `soil_amendment.json#lime` publishes `base_price.amount_cents = 3500`, `unit = 't'` with the note "The source writes t; its intended ton conversion is unresolved", provenance `estimate/low`.

**Fix.** Correct the premise to "one of five" in the prompt/design docs; resolve and publish the ton conversion in the catalog and enforce it in `createLimeWorkOrder`.

**Regression.** + a 1 t/ac order debits the resolved price and lifts pH by the published curve; − an unresolvable unit is rejected with a specific code.

## F-I5 [Medium] economic viability not established

**Evidence (source-verified).** Purchase price, application cost and the yield/quality channel are source-verified, but no fixed-seed 365-day season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application and harvest and report the input's marginal contribution.

**Regression.** + margin reconciles to the ledger; − omitting the input yields the documented lower sufficiency/quality.

## F-I4 [Low] fallback schemas over-advertise ignored arguments

**Evidence (source-verified).** `tools/input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer orders; caller price keys are ignored by handlers (correct), but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression.** + provider schema rejects a caller `priceCents` override; − a valid catalog `product` + integer `quantity` dispatches.

## Re-verification / now-fixed items

- **F-I2 — REMOVED (inapplicable, not a source fix):** removed as inapplicable. `createLimeWorkOrder` (`registry-work-order-lime.ts` 50-63) rejects rates outside (0,10] t/ac; the stale "no max rate" finding was copied from the fertilizer path.
- **F-I1 — REMOVED (inapplicable, not a source fix):** removed as inapplicable. lime is a soil amendment, not a fertilizer product; `isFertilizerProductExpired` is never called on the lime path.

- **Still present:** F-L0, F-I5, F-I4.
- No source, test, config, catalog or `lat.md/` file was modified during this audit.
