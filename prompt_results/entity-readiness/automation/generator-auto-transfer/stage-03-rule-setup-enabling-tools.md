# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional. GN-M1: the `security` rule kind is shared with the yard camera.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Rule kind valid | Pass | source-verified | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381); `set_automation` validates (`tools/registry/operations.ts:415-421`) |
| Binds the switch | Pass, when unambiguous | source-verified | `automation-assets.ts#assetForRule` (372-396) matches profile `ruleKind: 'security'` |
| Unbound rule is intent | Pass | source-verified | `automation.ts:694-711` (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, `applied:false`) |
| Exact enabling tool | Partial | source-verified | no `enablingTool` on the advisory (702-710); message conflates buy/service |
| Disambiguation from the camera | **Fail** | source-verified | `security_camera` has the same `ruleKind: 'security'` (`automation-profiles.ts:170`); with both installed `assetForRule` returns undefined for an unbound rule (388-395), and `assetId` is hidden from the provider schema (GN-M4) |
| `assetId` discoverable | **Fail** | source-verified | read at `operations.ts:462`, hidden from the provider schema |

## Trace

`set_automation {ruleType:'security'}` -> rule stored -> Night `assetForRule(next,'security', target, assetId)`. With one security-kind asset it binds; with two and no `assetId` it is advisory. The camera's theft deterrence is asset-based (`farm-security.ts#theftDeterrenceFactor`), so it survives the ambiguity; the switch's standby notice does not.
