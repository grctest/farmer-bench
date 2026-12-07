# Stage 1 - Purchase and scale gate

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Profile | `robotic_milker`: 18,000,000c, 900,000c/yr, 6 kW, 4 h saved, 1.5 h hands, min 40 head, dairy only, rule `set_milking` (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`) | source-verified |
| Scale | `SCALE_NOT_MET` computed from real herd head, scoped to `targetSpeciesIds` for dairy (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`) | source-verified |
| Cap/cash | `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` before any posting | source-verified |
| Id/posting | `AUTO-ASSET-<n>` monotonic id; one `equipment` debit / `cash` credit | source-verified |
| Failed purchase | returns before mutation | source-verified |

## Findings

None new.
