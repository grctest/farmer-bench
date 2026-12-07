# Stage 3 - Night execution and the advisory trap

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Gate | `runNightAutomations` requires a serviced, powered asset (`src/farmbench/engine/automation.ts`) | source-verified |
| Advisory | no asset -> `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, state unchanged | source-verified |
| Power | `power_unavailable` + notice, state unchanged | source-verified |
| Once per night | `asset_already_executed_tonight:<id>` guard | source-verified |

## Findings

None new.
