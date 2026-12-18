# Stage 3: Rule setup and enabling tools

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

`set_automation` stores, bounds and cancels `auto_feeder` rules, and enforces the feeder link when `assetId` is supplied. But the provider schema omits `assetId`, so the exact-binding path the handler validates and the advisory recommends is not reachable from the advertised contract.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | One `set_automation` registration (order 59.5, phase M/A/E) with generated schema. The probe shows `action, advisoryOnly, amount, amountCents, cancel, cancelFeeCents, enabled, field_id, frostPocketOffsetC, guardianHerdId, guardian_herd_id, herd_id, nightMove, rainNextTicks, rule_id, rule_type, stop_rule, triggerCents, triggerPct, verb, withdrawal_ticks, work_order_id, dry_run` — **no `assetId`**, though the handler reads it (operations.ts line 495). |
| Reachable | PARTIAL | A rule can be created from `rule_type`/`rule_id`/`herd_id`; exact asset binding cannot be expressed. |
| Executed | PASS | The handler validates and stores the rule in `state.automation.rules` (operations.ts lines 532–553). |
| Effective | PASS | `runNightAutomations` consumes enabled rules through `assetForRule` (automation.ts lines 561–565, 743–748). |
| Observable and recoverable | PARTIAL | The result returns the stored rule; a rule with no serviced asset gets `no_execution_seam` plus an `AUTOMATION_RULE_ADVISORY` notice. The notice tells the agent to call `set_automation` with `assetId`, an argument the schema does not offer. |
| Settled and durable | PASS | `assertAdvancedSystemsState#assertAutomation` validates bounded rules, unique ids, known kinds, booleans, dates and trigger/amount ranges (invariants-advanced-systems.ts lines 164–208). |
| Repeatable and economical | PASS (setup) | Re-using the same `rule_id` replaces the rule in place (operations.ts lines 544–545); `cancel`/`enabled:false` removes it (434–447). |

## Trace

- `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (lines 371–378) = `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`. (`set_milking` is absent from the prompt's list; the source has six.)
- `src/farmbench/engine/state/advanced-systems-state.ts#AutomationRuleState` (383–403): optional `fieldId`, `herdId`, `assetId`, bounded `triggerPct`/`amount`, `enabled`, created stamps.
- `src/farmbench/tools/registry/operations.ts#set_automation` (420–555):
  - id defaults to `AUTO-<kind>` or an explicit `ruleId` (428–431);
  - cancel removes by id or returns `UNKNOWN_ID` (434–447);
  - unknown kind → `VALIDATION_ERROR` with `allowed` (448–454);
  - `triggerPct` 0–100 and `amount` 0–24 (455–476);
  - unknown field/herd ids are rejected (477–487);
  - `auto_feeder` requires one herd (488–494);
  - an explicit `assetId` must exist, must have matching `ruleKind` and, for `auto_feeder`, must be linked to the same herd (495–517);
  - one enabled rule per asset (518–530);
  - store/replace (532–553).
- `src/farmbench/engine/automation-assets.ts#assetForRule` (345–369): exact `assetId` binding first, else exact herd/field link, else a single unscoped asset; ambiguous or worn-out matches return `undefined`.
- `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules` (378–394) derives the bound set with the same resolver.
- Advisory text in `src/farmbench/engine/automation.ts` lines 756–765: with a serviced same-kind asset it says "Call set_automation with assetId and a distinct ruleId to bind one"; with none it says to buy and service the asset with `buy_automation`.

## Entity-specific checks from the prompt

- `AUTOMATION_RULE_KINDS` contains `auto_feeder`: yes.
- `assetForRule` binds `auto_feeder` to its rule: yes, by profile `ruleKind`.
- An unbound rule is reported as an intent: yes, `no_execution_seam` + advisory notice, `applied: false`.
- The agent is told the exact enabling tool to buy/service the matching asset: textually yes (`buy_automation`, `set_automation`), but the notice has no structured `enablingTool` (AF-L3).

## Findings

- **AF-M4 (Medium)** — `assetId` missing from `set_automation`'s provider schema, while the handler validates it and the advisory instructs using it. The advisory also cannot distinguish "ambiguous" from "asset linked to another herd"; in the latter case the suggested `assetId` call would still fail.
- **AF-L3 (Low)** — the advisory notice carries no structured `enablingTool`.

Back to the [pack index](README.md).
