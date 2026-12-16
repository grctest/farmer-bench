# white_mould - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.white_mould` (16 h wetness, flowering/grain_fill).
Finding WM-01 (Low): plan-derived magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours`,
`diseaseInfectionPressure` (thermal x wetness x canopy x inoculum), consumed by
`agronomy.ts#advancePestPressure` and `crop-zones.ts`.

## Stage 3 - Advisory-only separation
All gates pass. `pestLossBand` settles via `pestSettlementEconomics`;
`pestTreatmentDecision` alerts; `pestDailyGrowth`/`projectResistanceTrajectory`
advisory only (V-03). Finding WM-02 (Low).

## Stage 4 - Live settlement path
All gates pass. `sclerotiniaDiseasePressure` -> `sclerotiniaHarvestSettlement`
in `crop-completion-harvest.ts`; wetness-shaped pressure drives the dry-bean
disease grade helper as well.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold live; label/PHI/REI enforced; 2,800c/ac from the profile;
caller efficacy/cost ignored.

## Stage 6 - Crop loss and quality
All gates pass. Harvest settlement applies the profile loss; grade reaches every
sale outlet.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` via `fieldMoaResistance`.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` live; `wildlifeFieldFactor` trailing.

## Stage 9 - Observation and alerts
All gates pass. `pestObservationAlerts`; provisional-profile disclosure.

## Stage 10 - Failure modes and recovery
All gates pass. Specific refusals, no state minting.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed white-mould season executed.
