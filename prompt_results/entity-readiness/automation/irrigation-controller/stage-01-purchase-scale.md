# Stage 1 - Purchase and acreage gate

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Profile | 1,200,000c, 90,000c/yr, 2 kW, 0.5 h saved, 0.25 h hands, min 40 acres, `needsPivot: true`, rule `irrigation_timer` (`src/farmbench/engine/automation-profiles.ts`) | source-verified |
| Scale | `SCALE_NOT_MET` from real field acres (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`) | source-verified |
| Pivot requirement | `needsPivot` is part of the profile scale gate | source-verified |
| Cap/cash | `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` before posting | source-verified |
| Posting | `AUTO-ASSET-<n>`, one equipment/cash pair, no mutation on failure | source-verified |

## Findings

None new.
