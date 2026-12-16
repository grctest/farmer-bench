# waterhemp - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. `PEST_PROFILES.waterhemp` (three host crops, 10/35 C, 250 DD).
Finding WH-01 (Low): plan-derived magnitudes.

## Stage 2 - Pressure and infection model
All gates pass. `pestDegreeDaysForDay`, `leafWetnessHours`,
`diseaseInfectionPressure`; consumed by `agronomy.ts#advancePestPressure`.

## Stage 3 - Advisory-only separation
All gates pass. `pestLossBand` settles; `pestTreatmentDecision` alerts;
`pestDailyGrowth`/`projectResistanceTrajectory` advisory (V-03). Finding WH-02 (Low).

## Stage 4 - Live settlement path
All gates pass. `advancePestPressure`; harvest `pestSettlementEconomics`; the
weed seedbank advances on the Night path in `agronomy.ts`.

## Stage 5 - Economic threshold and treatment
All gates pass. `weedToolDecision` picks a legal stage-appropriate tool;
`weedPassChargeCents`/`pestTreatmentChargeCents` charge the published cost and
`weedChargeOrderTag`/`ledgerRecordsWeedOrder` dedupe the posting.

## Stage 6 - Crop loss and quality
All gates pass. `pestSettledValueFactor` at harvest; lot grade at every outlet.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP` 2,
underdose +0.15, tank-mix +0.05) via `fieldMoaResistance`; the seedbank persists
across seasons.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. `beneficialSuppression` live; mechanical weeding suppresses only
weed pressure (`crop-zones.ts#sprayControlRecently`).

## Stage 9 - Observation and alerts
All gates pass. `weedStageFromSeedbank`, `weedLadderCostOrdering`,
`scoutingVisibleResistance` and `weedManagementAlerts` name the next tool.

## Stage 10 - Failure modes and recovery
All gates pass. Out-of-stage tool, non-row-crop hoe, insufficient cash, blocked
label and duplicate application each refuse specifically; carryover plant-back is
enforced at planting.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed weed season executed.
