# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional. SC-M1: `security` is shared with the transfer switch.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Rule kind valid | Pass | source-verified | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381); `set_automation` validates (`tools/registry/operations.ts:415-421`) |
| Binds the camera | Pass, when unambiguous | source-verified | `automation-assets.ts#assetForRule` (372-396) matches profile `ruleKind: 'security'` |
| Unbound rule is intent | Pass | source-verified | `automation.ts:694-711` (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, `applied:false`) |
| Exact enabling tool | Partial | source-verified | no `enablingTool` on the advisory (702-710) |
| Disambiguation from the switch | **Fail** | source-verified | `generator_auto_transfer` also has `ruleKind: 'security'` (`automation-profiles.ts:159`); with both installed `assetForRule` returns undefined (388-395); `assetId` hidden from the provider schema (SC-M4) |
| Deterrence independent of the rule | Pass | source-verified | `installedSecurityCameras` reads assets, not rules (`automation-assets.ts:333-340`) |

## Trace

`set_automation {ruleType:'security'}` -> rule stored -> Night `assetForRule`. One security asset binds; two leave the rule advisory. The camera's deterrence is not blocked by the ambiguity (it is asset-based), but the camera never executes, so it never wears (SC-M6).
