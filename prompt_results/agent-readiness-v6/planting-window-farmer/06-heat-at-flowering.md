# 6. Heat at flowering

**Scope:** trace predicted and actual flowering through GDD/vernalization/photoperiod into
stage-specific heat loss and final grade/yield. Verify the effect is not a cosmetic advisory and
that the same persisted quality reaches every applicable sale outlet.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| Predicted flowering (advisory) | `phenology.ts#predictedFloweringDayFor`; `get_field_status.floweringProjection` (`assumedGddPerDay: CALIBRATED_DAILY_GDD = 12`, marked `advisory: true`) | source-verified | Pass |
| Actual stage from GDD | `stageForGdd` (fraction thresholds), `stageForStandGdd` (vernalization hold) | source-verified | Pass |
| Vernalization gate | `vernalizationProgress`, `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`, `vernalizationSatisfied` | source-verified | Pass |
| Photoperiod + solar GDD | `photoperiodFactor`, `solarGddModifier`, `effectiveGddForDay`, `quarterlyCropGdd` | source-verified | Pass — long-day winter wheat only; solar bounded ±sensitivity |
| Stage-specific heat loss | `floweringHeatYieldFactor` + `FLOWERING_HEAT_RULES` | source-verified | Pass — applied only when `stage === rule.stage` and hot-day count passes the minimum |
| Heat folding into quality | `evaluateCropKillGates` returns `floweringHeatFactor` → `agronomy.ts` `thermalQuality` → `dailyQualityProduct` → `cumulativeQuality` | source-verified | Pass (not cosmetic) |
| Heat kill | `FLOWERING_HEAT_RULES.killThresholdC` / `killMinimumHotDays` → `killCause:'heat'`, stage failed | source-verified | Pass |
| Persisted quality feeds yield | `biologicalYield` (in `yield.ts`) uses `cumulativeQuality`; `harvestedYield`; `harvestGrade` / `grainTestWeightBand` | source-verified | Pass |
| Same persisted quality at every sale outlet | `spotQuoteForLot` (single quote chain) + `lotSettlementGuard` (`settlement-guard.ts`) called by markets, specialty, market-channels, logistics, community, livestock sales | source-verified | Pass |
| Flowering heat days observed | `get_field_status.floweringHotDays`; `CropStandTelemetry.floweringHotDays` | source-verified | Pass |

## Complete trace

1. **GDD to stage:** `agronomy.ts#createAgronomySystem` per-tick computes `gddForDay` (base and
   upper temp, growing-season shift), `quarterlyCropGdd` applies vernalization (irreversible Night
   chill hours), photoperiod (long-day only) and solar. `stageForStandGdd` derives the stage; a
   winter stand held below its chilling requirement stays `vegetative` (`stageHoldForStand`).
2. **Heat evaluation:** `evaluateCropKillGates` (`crop-kill-gates.ts`) on a `stage==='flowering'`
   stand:
   - increments `floweringHotDays` on a Night tick when `tMaxC > thresholdC`, else resets to 0;
   - calls `floweringHeatYieldFactor(heatGroup.crop, heatGroup.stage, tMaxC, floweringHotDays)`;
   - optionally multiplies a heat-dome `domeLossPerDay`;
   - sets `killCause='heat'` on the kill threshold.
3. **Quality fold:** `agronomy.ts` composes `thermalQuality` as
   `1 - (1 - thermalQuality × frostSurvivalFactor × gradedFrostFactor × floweringHeatFactor) × compoundFactor`,
   then `dailyQualityProduct` (geometric product across six channels) → `seasonQualityIndex` →
   `stand.cumulativeQuality`.
4. **Settlement:** `applyHarvestCompletion` → `biologicalYield(yieldPotential, cumulativeQuality)`
   → `harvestedYield` → `harvestGrade` / `grainTestWeightBand` → lots graded once; the persisted
   grade travels with the lot through `effectiveGradeForLot` and `spotQuoteForLot`.
5. **Every outlet:** `lotSettlementGuard` composes food-safety hold, graded-lot hold/expiry, byproduct,
   lien release and contract-review consent; all secondary outlets (markets, markets-specialty,
   market-channels, logistics, community, livestock-sales) invoke it so no outlet skips the gate.
6. **Observation:** `get_field_status` publishes `floweringHotDays`, `predictedFloweringDay`,
   `floweringProjection` (advisory), `stage`, `cumulativeQuality`-derived fields; harvest `explain`
   block exposes limiters from the same helpers.

## Notes

- The flowering projection is explicitly **advisory** (`assumedGddPerDay: CALIBRATED_DAILY_GDD`)
  and does not itself book work; the live effect is the actual `tMaxC` heat-day count at the
  flowering stage.
- Heat loss is bounded to the stage window; outside `rule.stage` the factor returns 1.

## Stage verdict

**Functional in source.** Heat at flowering is a live, persisted quality effect that reaches yield,
grade and every sale outlet; the projection is clearly labelled advisory.
