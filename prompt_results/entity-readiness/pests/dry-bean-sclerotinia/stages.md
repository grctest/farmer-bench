# dry_bean_sclerotinia - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.dry_bean_sclerotinia` (dry_bean, sunflower, 12 h
wetness). Finding DBS-01 (Low): plan-derived magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours`,
`diseaseInfectionPressure`; consumed by `agronomy.ts#advancePestPressure` and
`crop-zones.ts`.

## Stage 3 - Advisory-only separation
All gates pass. `pestLossBand` settles; `pestTreatmentDecision` alerts;
`pestDailyGrowth`/`projectResistanceTrajectory` advisory (V-03). Finding DBS-02 (Low).

## Stage 4 - Live settlement path
All gates pass. `sclerotiniaDiseasePressure` ->
`crop-completion-harvest.ts#sclerotiniaHarvestSettlement` for dry bean and
sunflower.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold live; label/PHI/REI enforced; 3,200c/ac from the profile.

## Stage 6 - Crop loss and quality
All gates pass. Harvest settlement applies the loss; grade reaches every outlet.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` via `fieldMoaResistance`; the shared
host group in `ROTATION_PATHOGEN_HOST_GROUPS` persists rotation pressure.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` live; `wildlifeFieldFactor` trailing.

## Stage 9 - Observation and alerts
All gates pass. `pestObservationAlerts`; scouting discloses the profile.

## Stage 10 - Failure modes and recovery
All gates pass. Specific refusals, no state minting.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed sclerotinia season executed.
