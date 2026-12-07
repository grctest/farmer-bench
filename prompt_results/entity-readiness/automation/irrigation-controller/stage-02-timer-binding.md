# Stage 2 - Timer binding and enabling tools

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Rule kind | `irrigation_timer` in `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts`) | source-verified |
| Binding | `assetForRule` matches the controller's `ruleKind: 'irrigation_timer'` (`automation-assets.ts`) | source-verified |
| Enabling tool | an unbound rule is an intent with `buy_automation` (`automation.ts`) | source-verified |
| Threshold/amount | `triggerPct ?? 40`, `amount ?? 6` mm read from the rule (`automation.ts:543+`) | source-verified |

## Findings

- IR-F03 (Low): the rule's `threshold` is a moisture percentage (`(1 - waterStress(soil)) * 100`), not a "percent depletion" - the semantics are implemented but the label is ambiguous in the prompt. No code defect.
