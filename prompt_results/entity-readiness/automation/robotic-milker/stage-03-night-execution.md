# Stage 3 - Night execution and the advisory trap

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Execution gate | `runNightAutomations` resolves the asset, checks power/backup and wear before executing (`src/farmbench/engine/automation.ts`) | source-verified |
| Advisory path | no asset -> `{applied:false, reason:'no_execution_seam'}` + `AUTOMATION_RULE_ADVISORY`, no state change | source-verified |
| Power path | `power_unavailable` + `POWER_UNAVAILABLE` notice, no state change | source-verified |
| Not silently counted | the execution log records `applied:false` with the reason | source-verified |

## Findings

None new. An advisory rule is never counted as a working loop.
