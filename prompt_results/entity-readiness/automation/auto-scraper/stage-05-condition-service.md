# Stage 5 - Condition decay and service

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Wear | `useAutomationAsset` condition -1 per executed night, undefined at 0 (`src/farmbench/engine/automation-assets.ts`) | source-verified |
| Service | `serviceAutomationAsset` restores to 100 at 240,000c | source-verified |
| Alert | `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` -> `automationAssetConditionAlerts` | source-verified |
| Worn stop | `assetForRule` never returns a worn asset | source-verified |

## Findings

None new (the wear-vs-load simplification noted for the milker applies equally).
