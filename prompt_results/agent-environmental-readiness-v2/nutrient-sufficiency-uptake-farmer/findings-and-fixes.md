# Findings and fixes

Severity-ranked, source-only findings for the nutrient-sufficiency uptake lens. No
runtime probe was run; each finding cites the exact current symbol.

---

## N-1 - [Medium-High] Cell uptake credits organic-matter mineralization without a pool debit

**Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
(the `mineralized` / `available` block).

**What happens:** For nitrogen the cell path computes
`mineralized = max(0, organicMatterPct - 3) * 0.125`, adds it to `available`, and lets
`uptake = min(soilDemand, available)`. The subsequent
`src/farmbench/engine/soil.ts#applyNutrientFlux` removes `uptake` from the real pool
only. The organic pool is never debited and the mineral pool never receives the
credit.

**Why it matters:**

- If `pool < uptake <= pool + mineralized`, `applyNutrientFlux` throws
  `nutrient nitrogen flux exceeds available soil pool` - a crash in a zoned tick.
- If `pool >= uptake`, the stand still consumed demand that the pool could not
  supply, so the cell overstates sufficiency relative to the whole-field path
  (`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` has no such
  credit). Zoned and whole-field results diverge on identical soil.

**Exact fix:** Remove the ad-hoc credit. If mineralization is wanted per cell, debit
it explicitly, in one place, exactly like `soil.ts#updateSoilWithFlux` does:

1. Add a small helper in `soil.ts` (or reuse `dailyNitrogenMineralizationKgHa`) that
   returns `mineralizedKgHa` bounded by `activeOrganicNitrogenKgHa`.
2. Build `mineralizedSoil = { ...soil, activeOrganicNitrogenKgHa: soil.activeOrganicNitrogenKgHa - mineralizedKgHa }`
   and apply `applyNutrientFlux(mineralizedSoil, { applied: { nitrogenKgHa: mineralizedKgHa }, cropUptake: {}, losses: {} })`.
3. Run the uptake against `mineralizedSoil` and debit through the normal flux.
4. Add a `@lat` mention only if `lat.md` documents the cell path; do not edit
   `lat.md` in this rerun.

**Positive regression scenario:** organic matter 5%, N pool 120 kg/ha, corn at
mid-season demand -> cell and whole-field uptake are identical, and
`activeOrganicNitrogenKgHa` drops by exactly the mineralized amount.

**Negative regression scenario:** organic matter 5%, N pool 0.01 kg/ha, high demand
-> no `RangeError`; uptake is bounded by the pool (0.01) and sufficiency reports the
shortfall.

---

## N-2 - [Medium] Urea rain-before-incorporation penalty is unreachable at completion

**Where:** `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder`
calls `src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacy` with
`rainMmBeforeIncorporation: 0`.

**What happens:** The documented drop to 0.55 after 15 mm of rain can never fire,
because the rain argument is hardcoded to zero. The history-aware helpers
`nutrient-timing.ts#ureaIncorporationEfficacyFromHistory` and
`#wetSpringRetentionFromHistory` exist but have no production caller (only
`tests/unit/engine/w2-soil-water-nutrient-physics.test.ts`). The persisted
`nitrogenRetentionFactor` is only written for fall N orders
(`src/farmbench/tools/registry-work-orders.ts`, `fallNitrogen.retentionFactor`), so
split and incorporation efficacy are the only retention sources recomputed at
completion - and one of them is blind to rain.

**Exact fix:** Thread a rain source into the completion call:

1. `applyFertilizerWorkOrder` is called from `src/farmbench/engine/crop-completion.ts`
   without a seed. Pass the dispatcher seed (or the field's persisted daily precip)
   down, as `crop-zone-commit.ts` already receives `seed`.
2. Build `DailyPrecipObservation[]` for the 7 days before the completion day from
   `src/farmbench/engine/weather.ts#dailyWeather(seed, day).precipMm`.
3. Replace the `ureaIncorporationEfficacy({ ... rainMmBeforeIncorporation: 0 })`
   call with `ureaIncorporationEfficacyFromHistory({ form, incorporationPlanned,
   history, applicationDay: completedClock.day })`.
4. Do the same for the zoned path so both paths credit the same N.

**Positive regression scenario:** urea applied, 20 mm rain next day, no
incorporation -> retention includes 0.55, and the soil N gain is 45% lower than the
dry case.

**Negative regression scenario:** urea applied, no rain, incorporated -> retention
stays 1 and the pool gain matches `fertilizerNutrientApplication` exactly.

---

## N-3 - [Medium] `get_nutrient_status` sufficiency is systematically pessimistic early in the season

**Where:** `src/farmbench/tools/registry/observability.ts#getNutrientStatus` uses
`src/farmbench/engine/nutrient-demand.ts#nutrientUptakeProfile`, which divides
cumulative realized uptake by the full-season potential
(`cropPotentialNutrientUptakeKgHa`).

**What happens:** At 30% thermal time with perfect supply, the fraction is roughly
0.3, so `sufficiencyBand` reports `deficient` and an unattended agent may over-apply.
The profile publishes `relativeThermalTime` but no expected-to-date value.

**Exact fix:** In `nutrientUptakeProfile` add per row
`expectedUptakeToDateKgHa = potential * cumulativeBetaUptake(relativeThermalTime, shapes[nutrient])`
and `scheduleFraction = actual / expected` (1 when expected is 0). Keep
`uptakeFraction` for compatibility. In `getNutrientStatus`, base the band on
`scheduleFraction` and keep both numbers in the payload. Add the field to
`NutrientSufficiencyRow` and to any schema fallback entry that enumerates the row.

**Positive regression scenario:** 30% thermal time, full supply -> `scheduleFraction`
near 1, band `adequate`, while `uptakeFraction` remains near 0.3.

**Negative regression scenario:** 30% thermal time, half supply -> `scheduleFraction`
near 0.5, band `deficient`.

---

## N-4 - [Low-Medium] Cell and field uptake paths do not share arithmetic

**Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
versus `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.

**Differences:**

- Fixation: cell calls `cropNitrogenFixationFraction(cropId)` without soil N, so the
  soil-N suppression in `nutrient-demand.ts#cropNitrogenFixationFraction` never
  applies.
- Yield scale: cell omits `biomassFraction`, so a cover crop with zero yield potential
  scales to 0 instead of its thermal biomass (`nutrient-demand.ts#cropNutrientYieldScale`).
- Fruit set: cell reimplements only the pumpkin/dry-bean excess-N branch and omits the
  corn/corn_early VT gate in `crop-nutrients.ts#nitrogenFruitSetFactor`.
- N sufficiency: cell uses `nutrientSufficiency` while the field path uses
  `nitrogenStressFactor` (numerically the same clamp today, but two authorities).

**Exact fix:** Extract the per-nutrient loop into one shared helper parameterized by
`SoilState` and `CropStand`, and call it from both entry points; keep the cell wrapper
as a thin adapter. Add a parity test on identical soil/stand for corn, soybean and a
cover crop.

**Positive regression scenario:** identical soil and stand -> field and cell
`nutrientQuality` differ by less than 1e-9.

**Negative regression scenario:** legume on N-rich soil -> fixation is suppressed in
both paths, not only the field path.

---

## Non-findings (verified, so they are not re-reported)

- Whole-field and zoned fertilizer completion both thread
  `nitrogenRetentionEfficacyForOrder`; the older "retention dropped at completion"
  claim does not hold for those paths. The remaining hole is N-2.
- `nutrientSufficiency` returns 1 at zero demand; `phQualityFactor` floors at 0.7;
  `applyNutrientFlux` enforces `nitrogenKgHa = nitrate + ammonium`; harvest export is
  bounded by the pool (`settleCropNutrientsAtHarvest`).
