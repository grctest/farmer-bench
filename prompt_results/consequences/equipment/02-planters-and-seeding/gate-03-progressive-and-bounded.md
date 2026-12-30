# Gate 3 — Progressive and bounded

Requirement: seed error, emergence loss, wear, fuel, compaction and breakdown worsen under explicit clamps and integer settlement.

## Trace tuple

| Quantity | Mechanism | Clamp / integer settlement | Caller | Evidence |
|---|---|---|---|---|
| Planter seed error | `planterSeedErrorPct(overdue)` = `UNCALIBRATED_SEED_ERROR_PCT` = 0.12; overdue when `calibrationOverdue('planter', stamp, now)` (missing/stale > 365 days) | constant 0.12; population factor `(1 - 0.12)` | `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Uneven emergence | `unevenEmergencePenaltyPct(err) = min(1, err^2)` → 0.0144 at 0.12 | clamped `[0,1]`; `seedQuality` × (1 − penalty) | `crop-completion.ts` | source-verified |
| Population / target sensitivity | `plantingSeedbedFactor` uses `populationYieldFactor(target vs actual)`, planter depth, `DownForce`; `seedUnits` must be ≥20% of target | bounded factors; integer seeds checked | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `registry-work-order-planting.ts` | source-verified |
| Compaction | `compactionUplift`: wet base 0.02; `weightTerm = min(1, weight/6000) * (wet ? 0.12 : 0.04)`; pressure term; `compactionAfterPass` clamps `FieldState.compaction` to 0..1 | integer-safe rounded; no year reset | `soil-grading.ts#compactionUplift`; `crop-completion.ts` | source-verified |
| Planter wear | `applyMachineWear`: `0.1 * hours * wearFactor`, per-tick cap 5; `engineHours` accumulates; `lastServiceEngineHours` set at service; 100 h interval | clamp per tick and overall condition 0..100 | `machinery.ts#applyMachineWear`, `#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Breakdown | `breakdownHazard = min(0.25, 0.01 + 0.15*(1 − condition/100)*min(1, hours/10))`; paper `machineWorkRateFactor` 0 below condition 40 | clamped 0.25; seeded roll | `machinery.ts#breakdownHazard`; `machinery-system.ts` | source-verified |
| Fuel uplift | `UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT=0.08`; `SOFT_TYRE_FUEL_UPLIFT_PCT=0.08`; `overlapWastePct` 0.075; `machineWeightFuelUpliftPct = min(0.15,(implement+ballast)/200000)`; total capped at 1 | **BUG: Night burn calls `regimeFuelUplift(machine, op, clock, effectData)` without the implement, so planter calibration and fouling fuel uplifts do not enter the on-board tank draw.** `workOrderFuelBurnL` (preflight+quote) does pass the implement. | `machinery-system.ts#regimeFuelUplift` (line ~396 vs ~981); `workOrderFuelBurnL` | source-verified |
| Fouling | `implementFoulingPct = clamp(age since lastCleanout / INTERVAL, 0, 1)`; fuel uplift 0..0.08; wear uplift 0..0.1; `IMPLEMENT_FOULED` at ≥0.5 | clamped; baseline only exists after first cleanout (see finding F3) | `machinery.ts#implementFoulingPct`, `#foulingWearUpliftPct`; `machinery-system.ts` line ~467 | source-verified |
| Service neglect | `machineryNeglectUpliftPct` adds when `machineServiceOverdue` (hours ≤0 or odometer ≥500 km) | clamped | `machinery.ts` | source-verified |
| Weather / frost | `plantingFrostStandFails` seeded on `planting.frost`; `failedStandRisk` from `frostAssessment`; stand factor `1 - failedStandRisk` | bounded 0..1 | `tools/work-order-planning.ts`; `crop-completion.ts` | source-verified |
| Late planting | `calibratedPlantingYieldFactor` late tiers; `FINAL_PLANTING_VOID_FACTOR=0.7` when after final date and no override (caller override rejected) | piecewise bounded | `timing-curves.ts`; `crop-completion.ts` | source-verified |

## Per asset

All three planters share the same calibration/emergence/compaction/wear curves; `planter_16row` weight 4500 kg vs 2800 kg and 150 hp power unit make its compaction and fuel terms strictly larger; `potato_planter_4row` uses the same oversized/undersized seed-piece rates from the potato planting table.

## Gate result

**Partially functional.** Every clamp and integer settlement is live; seed error, emergence, compaction, wear and breakdown progress and stay bounded. The documented uncalibrated-planter fuel uplift is **not** applied on the actual Night tank draw (argument-plumbing gap), so the fuel leg of N1 is incomplete.
