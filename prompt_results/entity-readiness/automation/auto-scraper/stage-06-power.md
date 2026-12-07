# Stage 6 - Power and load

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Load | `automationLoadKw` sums serviced assets (2 kW for the scraper) | source-verified |
| Backup | `automationLoadWithinBackup` requires `generatorKw >= load` when the grid is down | source-verified |
| Gate | `runNightAutomations` returns `power_unavailable` otherwise | source-verified |
| Visibility | power status tool reports load/reserve/next tool (`src/farmbench/tools/registry/operations.ts`) | source-verified |

## Findings

None new.
