# 3. Rule setup and enabling tools

## Scope

Whether `set_milking` can be registered as a standing Night rule, whether exact
asset binding is reachable, and whether `assetForRule` is only a parlor lookup
or a real scheduler seam.

## Stage verdict

**Pass (source-verified; prior RM-01 resolved).** The prompt's premise that
`set_milking` is absent from `AUTOMATION_RULE_KINDS` no longer matches the
current tree. `set_milking` is admitted, `set_automation` validates it, and the
Night loop routes it to the robotic milker.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| `set_milking` in rule kinds | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | source-verified | Pass (array entries 1–6 include `set_milking`) |
| `set_automation` accepts it | `operations.ts#set_automation` handler | source-verified | Pass |
| Exact `assetId` binding reachable | `input-schema-fallbacks.ts` extra + handler | source-verified | Pass (`assetId` admitted, validated against installed asset's `ruleKind`) |
| `assetForRule` shared seam | `automation-assets.ts#assetForRule` | source-verified | Pass — used by `runNightAutomations`, `boundAssetIdsForRules`, `collectLivestock` and `capacity.ts` |
| Rule invariant validates kind | `invariants-advanced-systems.ts#assertAutomation` | source-verified | Pass |

## Full trace

- **Public tool/action**: `set_automation` in
  `src/farmbench/tools/registry/operations.ts` (order 59.5, domain `operations`,
  phase `M/A/E`).
- **Exact schema**: generated fallback keys include `action`, `ruleType`,
  `rule_id`, `kind`, `ruleId`, `cancel`, `enabled`, `triggerPct`, `amount`,
  `fieldId`/`field_id`, `herdId`/`herd_id`; the audited extras table adds
  `assetId` (`input-schema-fallbacks.ts:295`). Required alternatives: none.
- **Registration / availability predicate**: phase `M/A/E`; no tool-specific
  `available` predicate.
- **Handler**: validates that `kind` is in `AUTOMATION_RULE_KINDS`, that
  `triggerPct` ∈ [0,100] and `amount` ∈ [0,24], that `herdId`/`fieldId` exist,
  that an `assetId` exists and its profile `ruleKind` equals `kind`, and that no
  other enabled rule already binds the same `assetId`. Default id is
  `AUTO-<kind>`; explicit `ruleId` overrides it for a per-herd binding.
- **Engine mutation**: persists `AutomationRuleState` on `state.automation.rules`
  with `createdYearIndex`/`createdDay`. Cancel and `enabled:false` remove the
  matching rule id.
- **Scheduler / Night caller**: `runNightAutomations` (stage 4) consumes the
  persisted rule and resolves the asset through
  `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`.
  `boundAssetIdsForRules` derives the bound asset set so an installed asset with
  no enabled rule records `no_enabled_rule` instead of executing.
- **Persisted state / invariants**: `assertAutomation` validates the rule list
  (unique ids, known kind, boolean enabled, valid date, bounded trigger/amount);
  `MAX_AUTOMATION_RULES = 400`.
- **Observation / alert**: `get_automation_status` returns `rules`,
  `ruleAssets` (from `automationRuleAssets()`, which includes `set_milking` →
  `robotic_milker`) and `assetEffects`.
- **Ledger / NAV settlement**: none — standing rules are free intents; the asset
  is the priced capital.
- **Exact source symbols**:
  `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`,
  `src/farmbench/tools/registry/operations.ts#set_automation`,
  `src/farmbench/engine/automation-assets.ts#assetForRule`, `#boundAssetIdsForRules`,
  `src/farmbench/engine/automation.ts#runNightAutomations`,
  `src/farmbench/engine/scheduler/capacity.ts` (`assetForRule(state, 'set_milking', herd.id)`).
- **Evidence class**: `source-verified`.

## Findings

None. `assetForRule` is not merely a parlor lookup: the same helper feeds the
scheduler rule resolution, the observe/status projections and the dairy parlor
capacity gate.

## Regression scenarios

- Positive: with one installed `robotic_milker`, `set_automation` with
  `ruleType: 'set_milking'`, `ruleId: 'AUTO-milk-H1'`, `herdId: 'H1'`
  persists the rule; that night `runNightAutomations` records
  `asset_executed:robotic_milker:...`.
- Negative: `set_automation` with `ruleType: 'set_milking'` and an `assetId`
  for an `auto_feeder` is refused `VALIDATION_ERROR` with the required kind;
  a second enabled rule binding the same asset is also refused.
