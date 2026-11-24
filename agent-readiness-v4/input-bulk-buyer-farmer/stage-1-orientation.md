# Stage 1 — Orientation (v4, seed 1)

**Works.** `get_observation` reaches real state; the `pendingInputs` slice of `buildObservation` (now `src/farmbench/engine/observe-views.ts`) still surfaces undelivered orders. The market-ref price data exists in the catalog (`src/farmbench/engine/input-market.ts:625-628` reads `marketRef.pricesCents['corn']` and `priceProfiles`), so a macro move is computable.

**Broken.** `get_input_market` is still not an observation: `src/farmbench/tools/registry/markets.ts:1215-1229` computes `available` and `discountCents` entirely from caller `stock/requested/unitPriceCents/quantity/threshold/discountRate`. Probe returned `{available:50, discountCents:250}` from arbitrary args (F-01). `buildObservation`'s `allAlerts` (`observe-views.ts:1757-1784`) has no input-price, stock-level, macro-move, or shock-warning field (F-02). The agent cannot see what to buy or when, nor a coming stockout.

**Agent impact.** Orientation is blind on the persona's only decision axis (timing). Both items are code-level, unchanged from v3. Source-verified; F-01 probe-confirmed, F-02 source-verified, runtime not re-probed.
