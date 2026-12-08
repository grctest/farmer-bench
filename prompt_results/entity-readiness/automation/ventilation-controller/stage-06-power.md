# Stage 6 - Power and load

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Load | `automationLoadKw` includes 4 kW for the ventilation controller | source-verified |
| Backup | `automationLoadWithinBackup` requires `generatorKw >= load` when the grid is down | source-verified |
| Gate | `power_unavailable` otherwise | source-verified |
| Visibility | `get_automation_status` reports `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup` (`operations.ts:763-766`); `get_power_status` reports generator capacity/fuel, the low-reserve alert and last Night executions (`operations.ts:855-878`) | source-verified |

## Findings

None new.
