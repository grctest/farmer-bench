# Stage 3 — Development gate

Question: do `vernalizationProgress` and `vernalizationSatisfied` actually block jointing and
heading rather than only annotating the stand?

Docs: `lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`.
Sources: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `#effectiveGddForDay`,
`#vernalizationProgress`, `#vernalizationSatisfied`, `#solarGddModifier`,
`src/farmbench/engine/agronomy.ts#quarterlyCropGdd`,
`src/farmbench/engine/crop-zones.ts#advanceZoneTick`, `#isZoneMature`.

## What works

- **source-verified** `stageForStandGdd` clamps a candidate `flowering`, `grain_fill` or `mature`
  back to `vegetative` while a vernalizing stand is unsatisfied (`phenology.ts` lines 650-675).
  Jointing/heading are blocked in stage, not merely annotated.
- **source-verified** `effectiveGddForDay` multiplies thermal GDD by the vernalization fraction
  (and photoperiod/solar factors), so an unsatisfied stand accumulates development only partially
  (`phenology.ts` lines 1147-1184). `quarterlyCropGdd` passes the persisted counter for long-day
  stands (`agronomy.ts` lines 1195-1225).
- **source-verified** the zoned path applies the same fraction and requires `stage === 'mature'`
  for a vernalizing zone, so the 95 % GDD fallback cannot declare an unvernalized zone harvest-ready
  (`crop-zones.ts` lines 782-792, 880-887).
- **source-verified** `vernalizationProgress = clamp(chilling / required, 0, 1)` and
  `vernalizationSatisfied = progress >= 1`, both validating inputs (`phenology.ts` lines 1063-1092).

## Gaps

- **source-verified (High, V2)** the photoperiod input is computed by
  `chill-photoperiod.ts#dayLengthHours`, whose declination formula is Jan-based, but every
  production call site passes a March-based crop-year run day (`agronomy.ts` line 1217,
  `crop-zones.ts` line 784, `observe-views.ts` lines 3343/3361). The gate is ~59 days out of phase,
  which removes the intended winter suppression of GDD and compounds V1.
- **source-verified (High, V1)** because of the warm-night floor, the clamp is never reached by an
  in-window winter planting; the gate is wired but not binding.
- **source-verified** the release is a hard 1.0 threshold: a stand at 99.9 % is clamped exactly like
  one at 0 % for stage (GDD scaling is gradual), so there is no partial-release curve.
- **source-verified** `stageForGdd` is still called directly by bees/apiary reads
  (`bees.ts` lines 1103, 1723; `registry-apiary-contracts.ts` line 112;
  `registry-livestock-bees-actions.ts` line 1591), a second stage authority that bypasses the clamp.
- **source-verified** `vernalizationHours` is not validated by the state invariants
  (`state/invariants.ts` lines 1065-1121), while `vernalizationProgress` throws on negative or
  non-finite hours (`phenology.ts` lines 1067-1074).
- **source-verified** the requirement is the global constant 600 for every vernalizing stand
  (`phenology.ts` line 201; F5).

## Fix

- Feed `daylightHoursForRunDay` (or `janDayOfYearFromRunDay`) into `dayLengthHours` at every call
  site, and add a March-1 day-length test at 42°N.
- Recalibrate the chilling curve so an in-window warm winter can leave the stand short (V1), then
  consider a partial-release curve above ~0.9.
- Route bees/apiary stage reads through `stageForStandGdd`.
- Add `vernalizationHours` bounds to `assertCropStands`.
- Source the requirement per crop from the catalog with the constant as fallback.
