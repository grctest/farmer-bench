# Stage 3: Rule setup and enabling tools

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `set_automation` is registered once (order 59.5, `M/A/E`), but its exported schema omits `assetId` (AS-F01). |
| Reachable | PASS | No availability predicate or prerequisite; rule kind `overnight_work_continuation` is in `AUTOMATION_RULE_KINDS`. |
| Executed | PASS | Handler validates the kind, optional ids and numeric bounds, then persists the rule. |
| Effective | PARTIAL | The rule is persisted and consumed at Night, but a herd/asset scope mismatch is accepted here and refused later (AS-F06), and a shared rule kind can rebind silently (AS-F07). |
| Observable and recoverable | PARTIAL | `get_automation_status` publishes rules and `ruleAssets`; an unbound rule is reported at Night, but with a misleading enabling tool for a worn asset (AS-F04). |
| Settled and durable | PASS | Rules persist on `state.automation.rules` and are validated by `assertAutomation`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | `set_automation` (`operations.ts` 417-556). |
| Exported schema | Committed artifact `docs/reference/tools/operations.json`: `rule_type`, `rule_id`, `cancel`, `enabled`, `triggerPct`, `amount`, `herd_id`, `field_id`, `work_order_id`, `stop_rule`, ...; **no** `assetId`. |
| Registration / availability | `operationsToolEntries` order 59.5; phase `M/A/E`; no predicate. |
| Handler | Reads `ruleType`/`rule_type`/`kind`, `ruleId`/`rule_id`, `cancel`, `enabled`, `triggerPct`, `amount`, `fieldId`/`field_id`, `herdId`/`herd_id`, `assetId`/`asset_id` (lines 427-531). |
| Validation | Kind must be in `AUTOMATION_RULE_KINDS`; field and herd ids must exist; `auto_feeder` requires a herd; a named asset must exist, must have `ruleKind === kind`, and must not already be bound by another enabled rule (482-531). |
| Engine mutation | Replaces or appends one `AutomationRuleState` in `state.automation.rules` (532-553). |
| Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` rule loop (564-803) and `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules` (378-394). |
| Persisted state / invariants | `src/farmbench/engine/state/advanced-systems-state.ts#AutomationState` (406-408); `#AUTOMATION_RULE_KINDS` (371-378); validated by `invariants-advanced-systems.ts#assertAutomation` (164-208), capped at 400 entries via `MAX_ADVANCED_SYSTEM_ENTRIES` (36). |
| Observation | `get_automation_status` `rules` and `ruleAssets` (`operations.ts` 892-896); desk rows in `projectAutomationView` (2714-2728). |
| Evidence class | source-verified; committed-artifact for the schema. |

## Entity-specific checks

- `AUTOMATION_RULE_KINDS` currently holds six kinds: `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking` (`advanced-systems-state.ts` 371-378). The brief lists five; `set_milking` is the sixth.
- `assetForRule` binds a rule to an asset by profile `ruleKind`, honouring an exact `assetId`, then an exact `linkedId` match for the rule's herd/field, then a single unscoped asset, then a single serviced asset of that kind (`automation-assets.ts` 345-369).
- `boundAssetIdsForRules` reads only enabled rules and only assets that `assetForRule` resolves, so an unbound asset stays idle (378-394).
- A rule with no serviced asset records `no_execution_seam` and emits `AUTOMATION_RULE_ADVISORY`; a rule whose asset exists but is unbound reports `no_enabled_rule` for the asset (stage 4).
- `set_automation` does not check the 400-rule invariant cap before writing (AS-F09).

## Findings

- [AS-F01](findings-and-fixes.md#as-f01-high-set_automation-does-not-export-assetid) - the exact-binding argument the Night advisory tells the agent to use is absent from the exported schema.
- [AS-F04](findings-and-fixes.md#as-f04-medium-worn-out-advisory-names-buy_automation) - the advisory for a worn asset names `buy_automation`, which then refuses as already installed.
- [AS-F06](findings-and-fixes.md#as-f06-medium-set_automation-accepts-a-herdasset-scope-mismatch) - mismatched rule scope and asset link is stored, then silently refused at Night.
- [AS-F07](findings-and-fixes.md#as-f07-medium-shared-rule-kind-can-silently-rebind-to-another-asset) - the only serviced same-rule asset can take over a rule it was never meant for.
- [AS-F09](findings-and-fixes.md#as-f09-medium-set_automation-has-no-rule-count-guard) - the 401st rule makes the next invariant sweep throw.

Back to the [pack index](README.md).
