# gray_leaf_spot - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.gray_leaf_spot` with the 12-hour wetness threshold.
Finding GLS-01 (Low): plan-derived magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `leafWetnessHours` (rain `min(24, precip x 2.5)`, dew formula) x
thermal x canopy x inoculum through `diseaseInfectionPressure`; consumed by
`crop-zones.ts` and `agronomy.ts`.

## Stage 3 - Advisory-only separation
All gates pass. Same split as the pest family: `pestLossBand` settles,
`pestTreatmentDecision` alerts, `pestDailyGrowth`/`projectResistanceTrajectory`
advisory (V-03). Finding GLS-02 (Low).

## Stage 4 - Live settlement path
All gates pass. `agronomy.ts#advancePestPressure`; `crop-completion-harvest.ts`.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold live; spray label/PHI/REI gates enforced; 3,000c/ac from
the profile. Caller efficacy/cost ignored.

## Stage 6 - Crop loss and quality
All gates pass. `pestSettledValueFactor`; lot grade at every outlet.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` via `fieldMoaResistance` and the
spatial path.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` live; `wildlifeFieldFactor` trailing;
`beneficialFieldFactor` advisory.

## Stage 9 - Observation and alerts
All gates pass. `pestObservationAlerts`; `profileForCropState` disclosure.

## Stage 10 - Failure modes and recovery
All gates pass. Specific refusals, no state minting.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed GLS season executed.
