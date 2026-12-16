# Stage 2 - Product-to-nutrient conversion

## What works (source-verified)

- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication(productId, rateLbPerAcre, acres)`
  converts a product rate into element N/P/K (P2O5->P at 0.4364, K2O->K at 0.8302)
  and rejects unknown product ids at the boundary.
- `#nitrogenRetentionForApplication` combines independent fall, split and
  incorporation factors, and `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`
  scores single/two-same-stage/two-distinct-stage applications at 0.67/0.75/1.0.
- `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` settles the
  application into the soil pool through `src/farmbench/engine/soil.ts#applyNutrients`
  -> `applyNutrientFlux`, and `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`
  gates rate ceilings, top-dress cutoff and split staging.

## Gaps for an agent

- **Urea incorporation never sees rain.** At completion,
  `src/farmbench/engine/crop-operations.ts` line 510 passes
  `rainMmBeforeIncorporation: 0`, so `nitrogenRetentionForApplication` always
  treats unincorporated urea as if no rain had fallen, even after 15 mm when
  `src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacy` should
  drop it to 0.55. `ureaIncorporationEfficacyFromHistory` exists but is unused
  (Medium-High; the prompt's own caveat).
- Product conversion uses catalogue analyses; a product whose analysis is
  provisional is not flagged in the tool result (Low).

## Fix

Derive `rainMmBeforeIncorporation` from persisted field weather history
(`precipMmBeforeDay` over the field's daily precip record) at the completion
seam, or accept it as a validated caller input echoed under the ignored-args
policy.

## Verdict

**Exposed, reachable and functional**; one retention factor is starved of truth.
