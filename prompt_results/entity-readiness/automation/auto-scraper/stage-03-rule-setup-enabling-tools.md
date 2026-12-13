# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.** The rule kind exists and binds, but the shared `overnight_work_continuation` kind plus hidden `assetId` makes exact binding hard to discover.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Rule kind valid | Pass | source-verified | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381) includes `overnight_work_continuation`; `set_automation` validates it (`tools/registry/operations.ts:415-421`) |
| Binds `auto_scraper` | Pass | source-verified | `automation-assets.ts#assetForRule` (372-396) matches the profile `ruleKind`; `#boundAssetIdsForRules` (405-421) |
| Unbound rule is intent | Pass | source-verified | `src/farmbench/engine/automation.ts:694-711` (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, `applied:false`) |
| Exact enabling tool | Partial | source-verified | advisory has no `enablingTool` field (702-710); message conflates buy/service |
| Disambiguation | **Partial** | source-verified | `auto_scraper`, `grain_dryer_controller` and `egg_collector` all share `overnight_work_continuation` (`automation-profiles.ts:100,134,146`); with more than one installed, an unbound rule resolves to none (372-396), and the fix - `assetId` - is hidden from the provider schema (AS-M3) |
