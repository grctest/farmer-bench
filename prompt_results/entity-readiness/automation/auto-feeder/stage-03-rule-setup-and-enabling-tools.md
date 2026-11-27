# Stage 3 — Rule setup and enabling tools

**Verdict: Fully functional.** `auto_feeder` is a schedulable rule kind; unbound rules are reported as intents. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AUTOMATION_RULE_KINDS` includes `auto_feeder` | `src/farmbench/engine/state/advanced-systems-state.ts:370-377` | source-verified |
| `set_automation` tool validates rule kinds | `tools/registry/operations.ts:365`; `advanced-systems-state.ts:392` | source-verified |
| `assetForRule` binds ruleKind to asset | `src/farmbench/engine/automation-assets.ts:294-309` | source-verified |
| Unbound rule → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | `src/farmbench/engine/automation.ts:529-543` | source-verified |

## Full trace

- **Public tool / exact schema.** `set_automation(kind, herdId/fieldId, assetId?)`; `kind` validated against `AUTOMATION_RULE_KINDS`.
- **Handler.** Persists `AutomationRuleState` with exact `assetId` binding; invariants validate rule list (`invariants-advanced-systems.ts:180`).
- **Night caller.** `runNightAutomations` iterates enabled rules.
- **State + invariants.** `state.automation.rules` bounded; unique asset bindings.
- **Observation / alert.** Advisory notice names `buy_automation` as enabling tool.
- **Ledger / NAV.** No posting for rule setup.
- **Exact source symbols.** `AUTOMATION_RULE_KINDS` `advanced-systems-state.ts:370`; `assetForRule` `automation-assets.ts:294`; `set_automation` `operations.ts:365`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Agent is told the exact enabling tool: `AUTOMATION_RULE_ADVISORY` notice says "Buy and service the matching asset with buy_automation" (`automation.ts:540`). Pass.
- No shadow registration for auto_feeder; one rule kind, one profile ruleKind. Pass.
