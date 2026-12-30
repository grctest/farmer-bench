# Stage 3 — Rule setup and enabling tools

**Stage result: Partially functional (source-verified).** `set_automation` validates the rule kind, bounded numbers, field/herd existence and exact asset kind binding; `assetForRule` resolves `irrigation_controller` for `irrigation_timer`. Two validation gaps remain: an `irrigation_timer` without a field is accepted and then silently inert (IC-02), and a controller whose `linkedId` differs from the rule's `fieldId` is accepted but never runs (IC-03).

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| `AUTOMATION_RULE_KINDS` contains `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking` | source-verified | `src/farmbench/engine/state/advanced-systems-state.ts:376-385` | Pass |
| `set_automation` registered, phase `M/A/E` (Evening allowed), provider-visible | source-verified | `operations.ts:466-470` | Pass |
| Handler schema admits `ruleType`/`rule_type`/`kind`, `ruleId`/`rule_id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `triggerPct`, `amount`, `enabled`, `cancel` and `assetId` | source-verified | `input-schema-fallbacks.json#tools.set_automation`; `input-schema-fallbacks.ts:291-296` (`AUTOMATION_HANDLER_ARG_KEYS` adds `assetId`) | Pass |
| Bounded numeric validation: `triggerPct` 0-100, `amount` 0-24 | source-verified | `operations.ts:501-520`; invariant `invariants-advanced-systems.ts:176-195` | Pass |
| `fieldId`/`herdId` must exist when supplied | source-verified | `operations.ts:521-534` | Pass |
| Asset exists and its `ruleKind` equals the requested kind | source-verified | `operations.ts:536-555`; `automation-profiles.ts:106-118` | Pass |
| One enabled rule per asset (conflict refusal) | source-verified | `operations.ts:556-572` | Pass |
| Rule list cap (`MAX_AUTOMATION_RULES = 400`) | source-verified | `operations.ts:592-610` | Pass |
| `assetForRule` maps `irrigation_timer` → `irrigation_controller` and honours `rule.assetId` | source-verified | `automation-assets.ts:356-410`; `automation.ts:588-593` | Pass for execution |
| `irrigation_timer` requires a field at `set_automation` | source-verified | `operations.ts:534-536` (auto_feeder-only check) | **Fail — IC-02** |
| `asset.linkedId` is checked against `fieldId` | source-verified | `operations.ts:555-562` (auto_feeder-only) | **Fail — IC-03** |
| Unbound rule reported as an intent and directed to the exact enabling tool | source-verified | `automation.ts:770-808` (non-irrigation: `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` text naming `buy_automation`/`service_automation`); `automation.ts:565-759` (irrigation: no advisory) | Partial — IC-04 |
| `set_automation` confirms the binding in its success payload | source-verified | returns the stored rule including `assetId` (`operations.ts:602-610`) | Pass |

## Trace

1. `set_automation` with `{ ruleType: 'irrigation_timer', fieldId: 'F-001', triggerPct: 40, amount: 6, assetId: 'AUTO-ASSET-1' }` is normalized by `normalizeToolArgKeys` (`tools/registry-types.ts#TOOL_ARG_ALIASES`) and schema-checked.
2. The handler (`operations.ts:466-612`) validates the kind against `AUTOMATION_RULE_KINDS`, bounds `triggerPct` and `amount`, checks the field exists, checks the asset exists and has profile `ruleKind === 'irrigation_timer'`, rejects a conflicting enabled rule bound to the same asset, and stores `{ id: 'AUTO-irrigation_timer' | ruleId, kind, fieldId, assetId?, enabled: true, triggerPct?, amount?, createdYearIndex, createdDay }` in `state.automation.rules`.
3. `assetForRule(state, 'irrigation_timer', fieldId, assetId)` (`automation-assets.ts:381-409`) returns the controller when `asset.id === assetId` and the asset's `linkedId` is undefined or equals the field. Without `assetId`, it returns the unique linked/unscoped serviced controller.
4. At Night the rule is enabled and the irrigation branch (`automation.ts:575-759`) executes the controller through `executeAutomationAsset` (see stage 4/5).
5. The agent is directed to the enabling tools in two places: the rule advisory for non-irrigation intents (`buy_automation`, `service_automation`), and the irrigation `needs_activation` reason which names `activate_work_order`.

## Findings

- **IC-02 (Medium):** `set_automation` accepts `irrigation_timer` with no `fieldId`. Night logs `field_missing` (`automation.ts:607-617`) and never waters; there is no validation error and no enabling tool in the result.
- **IC-03 (Medium):** the `asset.linkedId` vs `rule.fieldId` consistency check exists only for `auto_feeder`; a mismatch silently disables the controller and produces no advisory.
- **IC-04 (Low):** unlike other kinds, `irrigation_timer` is not reported as `no_execution_seam`/advisory when no controller exists; it still proposes a water order (documented in `lat.md/scheduler.md:82`).
- **IC-06 (Low):** no required-argument alternative for `set_automation`; an empty call is refused by the kind check rather than the boundary.

## Regression scenarios

- **Positive:** `set_automation { ruleType: 'irrigation_timer', fieldId: 'F-001', triggerPct: 35, amount: 8 }` returns `OK` and `get_automation_status.rules` exposes the rule with the exact threshold and amount.
- **Negative:** (a) `{ ruleType: 'irrigation_timer' }` with no fieldId → `VALIDATION_ERROR` and unchanged rules (after IC-02 fix); (b) `{ ruleType: 'irrigation_timer', assetId: <auto_feeder id> }` → `VALIDATION_ERROR` with `ruleKind`; (c) second enabled rule binding the same asset → `VALIDATION_ERROR` with `conflictingRuleId`.
