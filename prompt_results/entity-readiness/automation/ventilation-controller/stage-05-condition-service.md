# Stage 5 - Condition decay and service

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Wear | condition -1 per executed night, undefined at 0 (`src/farmbench/engine/automation-assets.ts`) | source-verified |
| Service | restore to 100 at 120,000c | source-verified |
| Alert | `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` -> condition alerts | source-verified |
| Worn stop | `assetForRule` excludes worn assets | source-verified |

## Findings

None new.
