# Stage 6 - Power and load

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Load | `automationLoadKw` includes 4 kW for the ventilation controller | source-verified |
| Backup | `automationLoadWithinBackup` requires `generatorKw >= load` when the grid is down | source-verified |
| Gate | `power_unavailable` otherwise | source-verified |
| Visibility | power status reports load/reserve/next tool (`src/farmbench/tools/registry/operations.ts`) | source-verified |

## Findings

None new.
