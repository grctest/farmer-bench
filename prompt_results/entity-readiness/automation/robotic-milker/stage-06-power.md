# Stage 6 - Power and load

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Load | `automationLoadKw` sums serviced assets' `powerKw` (6 for the milker) (`src/farmbench/engine/automation-assets.ts`) | source-verified |
| Backup | `automationLoadWithinBackup`: grid up -> true; otherwise `generatorKw >= load` | source-verified |
| Power gate | `powerAvailable` + backup check in `runNightAutomations`, else `power_unavailable` with the `buy_automation`/refuel hint | source-verified |
| Observability | `get_power_status` reports load, reserve and next tool (`src/farmbench/tools/registry/operations.ts`) | source-verified |

## Findings

None new.
