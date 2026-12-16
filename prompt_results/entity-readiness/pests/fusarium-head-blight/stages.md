# fusarium_head_blight - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.fusarium_head_blight` (winter_wheat, barley,
flowering only). Finding FH-01 (Low): plan-derived magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours`,
`diseaseInfectionPressure`; consumed by `agronomy.ts#advancePestPressure` and
`crop-zones.ts`.

## Stage 3 - Advisory-only separation
All gates pass. `pestLossBand` settles; `pestTreatmentDecision` alerts;
`pestDailyGrowth`/`projectResistanceTrajectory` advisory (V-03). Finding FH-02 (Low).

## Stage 4 - Live settlement path
All gates pass. Harvest settlement applies the loss; DON composition reaches
`effectiveGradeForLot` through `donAdjustedMycotoxinRisk`.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold live; `CROP_SPRAY_WINDOWS` alerts the flowering window;
label/PHI/REI gates enforced; 2,400c/ac from the profile.

## Stage 6 - Crop loss and quality
All gates pass. The 0.3 max loss reaches grade and mycotoxin risk, and the malting
grade path rejects DON for barley.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` via `fieldMoaResistance`.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` live; `wildlifeFieldFactor` trailing.

## Stage 9 - Observation and alerts
All gates pass. `pestObservationAlerts`; spray-window alert.

## Stage 10 - Failure modes and recovery
All gates pass. Specific refusals, no state minting.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed FHB season executed.
