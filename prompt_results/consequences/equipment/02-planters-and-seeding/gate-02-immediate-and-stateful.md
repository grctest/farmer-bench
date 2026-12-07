# Gate 2 — Immediate and stateful

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` → `applyCalibrationConsequences`; `[[src/farmbench/engine/calibration.ts#planterSeedErrorPct]]`, `[[src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct]]` |
| Persisted state | `calibrationDays.planter` read at `dayOrdinal`; work-order `lastProgressHours`; stand/population at completion |
| Observation | `PLANTER_UNCALIBRATED` notice (`machinery-system.ts:1264-1277`) |
| Evidence class | source-verified |

Assessment: passes. An uncalibrated planter is "overdue by construction"
(`calibrationOverdue` returns true for a missing stamp, `calibration.ts:304-318`);
the notice reports 12% population error and the squared emergence penalty.
The planter also accrues condition loss and can break down like any machine
(`applyMachineWear`, `breakdownHazard`). Seed lot eligibility (trait licence,
certified/germ) is checked before planting (`seedLotPlantingEligibility`,
`src/farmbench/engine/varieties.ts:334`).
