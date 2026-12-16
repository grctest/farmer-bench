# potato_late_blight - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.potato_late_blight`; first-match order is
deterministic because the provisional PVY/blackleg rows are appended after it and
are skipped for settlement. Finding PLB-01 (Low): plan-derived magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours`,
`diseaseInfectionPressure`; consumed by `agronomy.ts#advancePestPressure` and
`crop-zones.ts`.

## Stage 3 - Advisory-only separation
All gates pass. `pestLossBand` settles; `pestTreatmentDecision` alerts;
`pestDailyGrowth`/`projectResistanceTrajectory` advisory (V-03). Finding PLB-02
(Low).

## Stage 4 - Live settlement path
All gates pass. Harvest settlement applies the loss; `potatoBlightPressure` feeds
the potato cure/quality path.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold live; label/PHI/REI enforced; 4,200c/ac from the profile.

## Stage 6 - Crop loss and quality
All gates pass. `pestSettledValueFactor` and `potatoBlightQuality`
(`clamp(1 - 0.6 x pressure, 0.4, 1)`) reach the lot grade at every outlet.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` via `fieldMoaResistance` and the
spatial path.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` live; `wildlifeFieldFactor` trailing.

## Stage 9 - Observation and alerts
All gates pass. `pestObservationAlerts`; blight pressure visible before the spray.

## Stage 10 - Failure modes and recovery
All gates pass. Specific refusals, no state minting.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed blight season executed.
