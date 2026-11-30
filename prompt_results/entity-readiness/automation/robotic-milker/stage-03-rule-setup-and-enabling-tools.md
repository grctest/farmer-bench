# Stage 3 — Rule setup and enabling tools (robotic milker, rerun3)

Verified current: `set_milking` IS a member of `AUTOMATION_RULE_KINDS` and is validated by `set_automation`; `runNightAutomations` routes it to the milker asset. The formerly-High RM-01 "advertised but unreachable" gap is resolved. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Rule-kind membership | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` includes `'set_milking'` (`:376`) | source-verified | RESOLVED (RM-01) |
| Validation | `tools/registry/operations.ts` checks membership | source-verified | pass |
| Night routing | `automation.ts:522-530`, `:586-587` routes `set_milking` to milker | source-verified | pass |
| Parlor gate lookup | `assetForRule(state,'set_milking',herdId)` in `scheduler/capacity.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `set_automation(ruleType:'set_milking', ...)`.
- **Handler:** writes enabled rule; status names enabling tools.
- **Night:** rule-bound, serviced, powered milker executes.

## Findings / now-fixed

- **RM-01 resolved**: prior "unreachable rule" claim is historical/committed-artifact; current rule is reachable and routed (source-verified).

## Renewal (current source, 2026-11-30)

**Stage 3 — Rule setup and enabling tools (robotic milker, rerun3)** is **fully functional** against current source. Live symbols for this path include `AUTOMATION_RULE_KINDS`, `set_automation`, `runNightAutomations`, `assetForRule`, `useAutomationAsset`, `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
