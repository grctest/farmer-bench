# Stage 1 - Purchase and scale gate

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Profile | 1,800,000c, 120,000c/yr, 4 kW, 0.75 h saved, 0.25 h hands, min 40 head, rule `frost_heater` (`src/farmbench/engine/automation-profiles.ts`) | source-verified |
| Scale | `SCALE_NOT_MET` from real head (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`) | source-verified |
| Cap/cash | `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` before posting | source-verified |
| Id/posting | `AUTO-ASSET-<n>`, one equipment/cash pair, no mutation on failure | source-verified |

## Findings

None new.
