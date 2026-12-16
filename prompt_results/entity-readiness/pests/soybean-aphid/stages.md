# soybean_aphid - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.soybean_aphid`; susceptible stages
vegetative/flowering; scouting exposes it. Finding SA-01 (Low): plan-derived
magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours`,
`diseaseInfectionPressure`; `agronomy.ts#pestPressureComponents`.

## Stage 3 - Advisory-only separation
All gates pass. `pestLossBand` -> `pestSettlementEconomics`; `pestTreatmentDecision`
-> threshold alert; `pestDailyGrowth`/`projectResistanceTrajectory` advisory only
(V-03). Finding SA-02 (Low).

## Stage 4 - Live settlement path
All gates pass. `agronomy.ts#advancePestPressure`,
`crop-completion-harvest.ts#pestSettlementEconomics`.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold formula is live; the spray path charges the profile cost
and enforces label/PHI/REI. Caller efficacy/cost is ignored.

## Stage 6 - Crop loss and quality
All gates pass. `#pestSettledValueFactor` at harvest; grade reaches every outlet.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` consumed by `fieldMoaResistance` and
the spatial path.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` (live) and `wildlifeFieldFactor` are
trailing factors; `beneficialFieldFactor` remains advisory.

## Stage 9 - Observation and alerts
All gates pass. `#pestObservationAlerts` publishes pressure, threshold, stage and
`spray_field`.

## Stage 10 - Failure modes and recovery
All gates pass. Specific non-destructive refusals; no lot or cash minted.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed aphid season executed.
