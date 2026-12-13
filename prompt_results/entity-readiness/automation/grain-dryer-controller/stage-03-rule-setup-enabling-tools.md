# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Rule kind valid | Pass | source-verified | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381); `set_automation` validates (`tools/registry/operations.ts:415-421`) |
| Binds the controller | Pass | source-verified | `automation-assets.ts#assetForRule` (372-396) matches profile `ruleKind` |
| Unbound rule is intent | Pass | source-verified | `automation.ts:694-711` (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, `applied:false`) |
| Exact enabling tool | Partial | source-verified | no `enablingTool` on the advisory (702-710); message conflates buy/service |
| Disambiguation | **Partial** | source-verified | `overnight_work_continuation` is shared by `auto_scraper`, `grain_dryer_controller` and `egg_collector` (`automation-profiles.ts:100,134,146`); a second installed asset makes an unbound rule ambiguous (`assetForRule` 388-395), and `assetId` is hidden from the provider schema (GD-M4) |
| `assetId` discoverable | **Fail** | source-verified | read at `operations.ts:462`, hidden from the provider schema |
