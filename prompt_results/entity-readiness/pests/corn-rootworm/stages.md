# corn_rootworm - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.corn_rootworm` (crops corn/corn_early, 10/30 C,
550 DD, 2,600c/ac, 0.75, 0.25, stages emergence/vegetative); `scout_field` exposes
the profile. Finding CRW-01 (Low): profile magnitudes are plan-derived estimates.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours` (no wetness requirement
for this insect), `diseaseInfectionPressure`; `agronomy.ts#pestPressureComponents`
seeds growth from a hash of seed/field/crop and scales by the degree-day share.

## Stage 3 - Advisory-only separation
All gates pass.

| Helper | Live caller? | Class |
|---|---|---|
| `pestDegreeDayPressure` | observation/advisory path | source-verified advisory band |
| `pestDailyGrowth` | advisory only | source-verified |
| `pestLossBand` | `pestSettlementEconomics` | source-verified live |
| `projectResistanceTrajectory` | tests only | source-verified advisory |
| `pestTreatmentDecision` | threshold alert | source-verified live |

Finding CRW-02 (Low): the degree-day band is advisory-only (V-03).

## Stage 4 - Live settlement path
All gates pass. `src/farmbench/engine/agronomy.ts#advancePestPressure`;
`src/farmbench/engine/crop-zones.ts` disease pressure;
`src/farmbench/engine/crop-completion-harvest.ts#pestSettlementEconomics` at harvest.

## Stage 5 - Economic threshold and treatment
All gates pass. `economicThresholdPressure = clamp(cost / (cropValue x maxLoss x efficacy))`;
a spray work order enforces label/PHI/REI/buffer and charges the profile cost through
`src/farmbench/engine/pests.ts#pestTreatmentChargeCents` / `weedPassChargeCents`.
Caller-supplied efficacy or cost is echoed as ignored.

## Stage 6 - Crop loss and quality
All gates pass. `#pestSettledValueFactor` applies the profile loss at harvest;
`#pestCropValueCentsPerAcre` supplies the alert crop value; the loss flows through
the lot grade every outlet reads.

## Stage 7 - Resistance across seasons
All gates pass. `#resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP` 2,
underdose +0.15, tank-mix +0.05) is consumed by
`src/farmbench/engine/agronomy.ts#fieldMoaResistance` and
`src/farmbench/engine/spatial-nutrients-spray-health.ts`.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `src/farmbench/engine/beneficials.ts#beneficialSuppression` and
`src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` are trailing factors on the
same field pest quality; `beneficialFieldFactor` stays an advisory scouting helper.

## Stage 9 - Observation and alerts
All gates pass. `#pestObservationAlerts` names the threshold, stage window and
`spray_field` enabling tool; `profileForCropState` discloses provisional profiles.

## Stage 10 - Failure modes and recovery
All gates pass. Out-of-stage pest -> zero pressure; insufficient cash/label/PHI ->
specific spray rejection; duplicate spray -> `DUPLICATE_SPRAY`; caller efficacy ->
ignored. Rejections leave state unchanged.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed rootworm season executed;
treatment cost versus yield saved is not measured.
