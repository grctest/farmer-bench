# Stage 3 - Rule setup and enabling tools

**Verdict: Fully functional.** RM-01 is resolved in current source: `set_milking` is a schedulable rule kind. The prompt's stage-3 text saying it is absent is stale.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `set_milking` in `AUTOMATION_RULE_KINDS` | Pass | source-verified | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381) |
| `set_automation` accepts it | Pass | source-verified | `src/farmbench/tools/registry/operations.ts:415-421` validates against the same list; the description interpolates the list (391) |
| Exact asset binding validated | Pass | source-verified | operations.ts:462-497: profile `ruleKind` must equal the rule kind (`set_milking` for the milker), one enabled rule per asset |
| `assetForRule` binds the milker | Pass | source-verified | `automation-assets.ts#assetForRule` (372-396) matches on profile `ruleKind`; the same helper is the dairy-parlor gate (`scheduler/capacity.ts:449`; `tools/livestock/registry-livestock.ts:1285`) |
| Night executes the rule | Pass | source-verified | non-irrigation branch, `src/farmbench/engine/automation.ts:685-747` |
| Unbound rule is an intent | Pass | source-verified | `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` (694-711) |
| Enabling tool named | Partial | source-verified | no `enablingTool` on the advisory (702-710); `assetId` not in the provider schema (RM-M4, RM-L3) |

## Trace

`set_automation {ruleType: 'set_milking', herdId}` -> rule `AUTO-set_milking` (or explicit `ruleId`) -> Night `assetForRule(next,'set_milking',rule.herdId,rule.assetId)` -> serviced, powered milker -> `autoMilking`. `manage_livestock action=set_milking` is a different action (it sets `milkingsPerDay` on the herd, `registry-livestock-husbandry.ts:931-975`); the shared name is not a conflict because one is a tool action and the other a Night rule kind.
