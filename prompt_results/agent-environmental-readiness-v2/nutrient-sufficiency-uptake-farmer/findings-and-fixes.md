# Findings and fixes — nutrient-sufficiency uptake farmer

Severity-ranked. Each finding names the exact file/symbol and a concrete fix.
Grounding: static read only (see `verification.md`).

Tally: **Critical 0 · High 1 · Medium 3 · Low 3 · Info 1**.

---

## N-01 · High · Organic-matter mineralization credited without a pool debit

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
  (lines ~365-377), reached from the grid tick.
- **What:** `mineralized = max(0, organicMatterPct - 3) * 0.125` is added to
  `available` for nitrogen uptake, but the subsequent `applyNutrientFlux` only
  removes from mineral pools. `activeOrganicNitrogenKgHa` is never debited, so
  nitrogen is created from nothing every tick.
- **Why it matters:** mass balance is violated on zoned/grid runs; sufficiency
  is inflated by a free N source, so the agent's fertilizer decisions are
  mispriced.
- **Fix:** before `available`, do
  `const mineralized = ...; soil = { ...soil, activeOrganicNitrogenKgHa: soil.activeOrganicNitrogenKgHa - mineralized }`
  or route the credit through `updateSoilWithFlux`'s `nitrogenProcessLedger`
  (`src/farmbench/engine/soil.ts#postNitrogenProcessFlux`) so
  `assertNutrientMassBalance` reconciles it.
- **Test:** extend a spatial nutrient unit test to assert the active-organic
  pool decreases by exactly `mineralized`.

## N-02 · Medium · Spatial fertilizer application drops nitrogen retention

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts` line ~519
  (`fertilizerNutrientApplication(productId, rateLbPerAcre, 1)`).
- **What:** no retention argument, so fall-applied / unincorporated urea gets
  full credit in zoned fields, while the scalar path applies
  `nitrogenRetentionForApplication` in
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  (lines 517-529).
- **Fix:** pass `nitrogenRetentionForApplication(...)` (or the persisted
  retention factor) into the third/fourth arguments, or call the same completion
  handler for cells.
- **Test:** same field, same order, scalar vs zoned → equal retained N.

## N-03 · Medium · Mixed sufficiency semantics between N and P/K

- **Where:** `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`
  lines 258-264; `src/farmbench/engine/soil.ts#nutrientSufficiency`.
- **What:** N uses `nitrogenStressFactor`, P/K use `nutrientSufficiency`. They
  agree for positive demand but diverge at `demand == 0` and are separate
  identities feeding the same Liebig `min`.
- **Fix:** use one function for all three (the N branch can stay a named wrapper
  that delegates to `nutrientSufficiency`) and document the zero-demand
  convention once.
- **Test:** table test asserting all three nutrients agree on `demand == 0`.

## N-04 · Medium · Burn factors can cancel fertilization gains, thresholds far from the code

- **Where:** `src/farmbench/engine/crop-nutrients.ts` line ~287
  (`burnFactorsForSoil`), defined in
  `src/farmbench/engine/spatial-nutrients-spray-health.ts`.
- **What:** over-applying to raise sufficiency can trip salt/burn penalties that
  lower `nutrientQuality`; the agent has no read exposing the burn margin, and
  the thresholds live in a different module from the sufficiency loop.
- **Fix:** expose the burn headroom in the field-status nutrient profile and
  move the burn constants next to `nutrientUptakeProfile`.
- **Test:** rate sweep asserting `nutrientQuality` is unimodal with a visible
  optimum.

## N-05 · Low · Doc/code divergence on where OM mineralization lives

- **Where:** `lat.md/nutrient-herd-detail.md` line 17 vs
  `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.
- **What:** the doc says `applyCropNutrientUptake` credits OM mineralization;
  only the spatial cell function does, and the scalar function has no such term.
- **Fix:** correct the doc to name
  `spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`, or add the
  term (with debit, per N-01) to the scalar path.

## N-06 · Low · No nutrient term in `yieldPotential`; profit edge saturates invisibly

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential`.
- **What:** nutrients enter only through `dailyQualityProduct`; when other
  channels already drive quality toward zero, extra nutrient spend has almost
  no marginal return, and the profile read does not reveal that saturation.
- **Fix:** surface the current `cumulativeQuality` channel breakdown in field
  status so the agent can see which channel is binding.

## N-07 · Low · Nutrient profile read is instantaneous, not accumulated

- **Where:** `src/farmbench/tools/registry/observability.ts` line ~2567
  (`nutrientUptakeProfile`) vs settlement in
  `src/farmbench/engine/phenology.ts#dailyQualityProduct`.
- **What:** the read is computed from current pools/GDD; settlement uses the
  accumulated product. They can disagree after a mid-season stress.
- **Fix:** publish the accumulated nutrient channel next to the instantaneous
  profile.

## N-08 · Info · pH penalty saturates at 0.7

- **Where:** `src/farmbench/engine/soil.ts#phQualityFactor`.
- **What:** floors at 0.7 for pH ≤ 5 or ≥ 8, so further acidification (down to
  the 4.5 floor in `crop-operations.ts`) costs nothing more. This is a modelling
  choice, not a bug, but it understates lime value at the extremes.
- **Fix (if intended otherwise):** widen the floor or make the limb slope
  configurable; otherwise document the saturation as intentional.
