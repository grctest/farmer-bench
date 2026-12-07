# Gate 3 — Progressive and bounded

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct]]`, `[[src/farmbench/engine/calibration.ts#calibrationFuelUpliftPct]]`, `[[src/farmbench/engine/machinery.ts#breakdownHazard]]` |
| Persisted state | stand/population error, fuel, condition |
| Evidence class | source-verified |

Assessment: passes. Seed error is a fixed 12% debit while overdue (not unbounded);
emergence penalty is `min(1, error^2)` (`calibration.ts:205-210`); planter fuel
uplift is 8% within a combined cap of 1.0 (`calibration.ts:386-400`). Repeated
planting with the same overdue planter re-applies the same bounded debit, not a
compounding one.
