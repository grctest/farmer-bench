# 03 — Rule setup and enabling tools

## Public surface

- **Tool/action:** `set_automation`, domain `operations`, phase `M/A/E`.
- **Input schema:** generated fallback keys include `ruleType`/`rule_type`/`kind`, `ruleId`/`rule_id`, `assetId`, `herdId`/`herd_id`, `fieldId`/`field_id`, `triggerPct`, `amount`, `cancel`, `enabled`.
- **Rule vocabulary:** `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` is
  `['irrigation_timer','frost_heater','auto_feeder','security','overnight_work_continuation','set_milking']`.
  (`set_milking` is present in current source in addition to the five named in the prompt.)
- **Handler:** `operations.ts#set_automation`.

## Binding trace

1. `kind = stringArgAny(input, 'ruleType','rule_type','kind')`.
2. `id = ruleId || (kind ? 'AUTO-'+kind : '')`, so a ventilation rule defaults to `AUTO-frost_heater`.
3. Cancel path (`cancel === true` or `enabled === false`) requires an existing rule id (`UNKNOWN_ID`) and removes it.
4. Validates `kind ∈ AUTOMATION_RULE_KINDS` (`VALIDATION_ERROR` otherwise).
5. Validates `fieldId`/`herdId` exist (`UNKNOWN_FIELD`/`UNKNOWN_ID`); `auto_feeder` requires a herd.
6. If `assetId` is supplied, the asset must exist (`UNKNOWN_ID`), its `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind` must equal `kind` (`VALIDATION_ERROR` otherwise), and no other enabled rule may already bind the same `assetId`.
7. Stores `{id, kind, fieldId?, herdId?, assetId?, enabled:true, triggerPct?, amount?, createdYearIndex, createdDay}` into `state.automation.rules`; enforces `MAX_AUTOMATION_RULES = 400` (`RECORD_CAP_EXCEEDED`).

## `assetForRule` binding

`automation-assets.ts#assetForRule(state, ruleKind, targetId, assetId)`:

- candidates = `assetsForRuleKind(state, ruleKind)` → profile `ruleKind === ruleKind` **and** `conditionPct > 0`;
- explicit `assetId` → exact matching candidate (and linkedId must be undefined or the target);
- no `assetId` + `targetId` → exactly one exact-linked candidate, else one unscoped candidate;
- ambiguity returns `undefined` (the Night pass then reports an advisory).

For `ventilation_controller` (`ruleKind: 'frost_heater'`), a `frost_heater` rule binds the asset explicitly via `assetId` or implicitly when exactly one serviced controller exists.

## Enabling-tool guidance

- `get_automation_status` returns `ruleAssets: automationRuleAssets()` — for each rule kind, the exact asset kinds that execute it — and `assetEffects`, so an agent can see `frost_heater → ventilation_controller`.
- The Night advisory message (stage 04) names the concrete enabling tool: `set_automation` to bind an ambiguous asset, `service_automation` to fix a worn asset, `buy_automation` to buy a matching asset.
- An unbound `frost_heater` rule is stored as an intent (OK) and only becomes executable once a matching serviced asset exists.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Rule kinds include `frost_heater` | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | source-verified |
| `ventilation_controller` → `frost_heater` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | source-verified |
| Exact `assetId` validation | `operations.ts#set_automation` | source-verified |
| Binding resolution | `automation-assets.ts#assetForRule`, `#boundAssetIdsForRules` | source-verified |
| Enabling tool surface published | `automation-assets.ts#automationRuleAssets`, `operations.ts#get_automation_status` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
