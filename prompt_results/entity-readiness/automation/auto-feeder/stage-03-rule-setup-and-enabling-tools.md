# Stage 3 — Rule setup and enabling tools (auto feeder, rerun3)

Verified current: `set_automation` accepts `auto_feeder` via `AUTOMATION_RULE_KINDS`; `assetForRule` binds the matching asset; an unbound rule is reported as `no_execution_seam` with the enabling tool. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Rule kinds | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` includes `'auto_feeder'` | source-verified | pass |
| Validation | `tools/registry/operations.ts` checks membership | source-verified | pass |
| Binding | `automation-assets.ts#assetForRule/#boundAssetIdsForRules` | source-verified | pass |
| Unbound advisory | `automation.ts#runNightAutomations` `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | source-verified | pass |

## Full trace

- **Tool/action:** `set_automation(ruleType/rule_type:'auto_feeder', ...)`.
- **Handler:** writes enabled rule; status names `buy_automation`/`service_automation` as enabling tools.
- **Night:** rule-bound asset executes only when serviced and powered.

## Findings / now-fixed

- No current finding; the prior "unreachable rule" premise does not apply to the feeder.
