# Stage 2 - Rule setup and enabling tools

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Rule kinds | `AUTOMATION_RULE_KINDS` includes `set_milking` (`src/farmbench/engine/state/advanced-systems-state.ts:371-378`) | source-verified |
| Binding | `assetForRule(state, 'set_milking', herdId, assetId?)` resolves a serviced `robotic_milker` (`src/farmbench/engine/automation-assets.ts#assetForRule`) | source-verified |
| Enabling tool | unbound rule reports the advisory and points at `buy_automation` (`src/farmbench/engine/automation.ts`) | source-verified |

## Findings

### RM-F01 - Prompt's "set_milking unreachable" premise is stale (Low)

The prompt says `set_milking` is not a member of `AUTOMATION_RULE_KINDS`. Current source includes it, and the Night loop comments that it reaches the robotic milker through the rule-bound path. The advertised rule is reachable.

- Fix: update the prompt/notes. No code change.
- Positive regression: `set_automation rule=set_milking herdId=...` is accepted and executes when a serviced powered milker exists.
- Negative regression: without an asset the rule reports advisory and changes no state.
