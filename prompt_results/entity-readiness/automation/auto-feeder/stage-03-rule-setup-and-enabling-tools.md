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

## Renewal (current source, 2026-11-30)

**Stage 3 — Rule setup and enabling tools (auto feeder, rerun3)** is **fully functional** against current source. Live symbols for this path include `automation-profiles.ts#PROFILES`, `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation.ts#executeAutomationAsset`, `automation-effects.ts#autoFeed`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
