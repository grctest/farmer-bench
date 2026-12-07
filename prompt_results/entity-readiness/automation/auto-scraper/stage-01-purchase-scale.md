# Stage 1 - Purchase and scale gate

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Profile | `auto_scraper`: 4,000,000c, 240,000c/yr, 2 kW, 1 h saved, 0.25 h hands, min 60 head, rule `overnight_work_continuation` (`src/farmbench/engine/automation-profiles.ts`) | source-verified |
| Scale | `SCALE_NOT_MET` from real herd/field head (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`) | source-verified |
| Cap/cash | `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` before posting | source-verified |
| Id/posting | `AUTO-ASSET-<n>`; single equipment/cash pair; no mutation on failure | source-verified |

## Findings

None new.
