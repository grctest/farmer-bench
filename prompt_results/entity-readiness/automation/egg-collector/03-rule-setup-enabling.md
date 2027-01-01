# 03 — Rule setup and enabling tools

## Verdict

**Partially functional.** The rule kind, exact `assetId` binding and enabling tools exist and are validated, but the "intent" state is not explicitly labelled at set time, and the Night advisory notice carries no structured `enablingTool` (EC-F2).

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Registration | `operations.ts` (`set_automation`, order 59.5, phase `M/A/E`) | exactly one entry; no availability predicate | source-verified |
| Rule kinds | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | `irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation, set_milking` | source-verified |
| Schema | generated fallback + `AUTOMATION_HANDLER_ARG_KEYS` (`assetId`) | admits `ruleType/rule_type/kind`, `ruleId`, `fieldId`, `herdId`, `assetId`, `triggerPct`, `amount`, `enabled`, `cancel` | source-verified |
| Handler validation | `operations.ts` `set_automation` | closed kind set; `triggerPct` 0..100; `amount` 0..24; unknown field/herd/asset refused; `assetId` must match `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind`; one enabled rule per asset; cap 400 | source-verified |
| Binding resolution | `automation-assets.ts#assetForRule` | exact `assetId` binding → same-kind scanned; else legacy `linkedId` / single unscoped candidate; ambiguous matches return `undefined` | source-verified |
| `egg_collector` → rule | `AUTOMATION_ASSET_PROFILES.egg_collector.ruleKind` | `overnight_work_continuation`; `assetForRule` matches the profile `ruleKind` | source-verified |
| Rule-layer authority | `automation-assets.ts#boundAssetIdsForRules` | an installed asset with no enabled bound rule is not executed and logs `no_enabled_rule` | source-verified |
| Intent reporting | `set_automation` returns the stored rule; no explicit "intent/no asset" field; `get_automation_status` returns `rules` + `ruleAssets`; Night reports `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | advisory exists; no structured intent flag or structured enabling tool | source-verified |
| Enabling tool text | advisory message names `set_automation` / `service_automation` / `buy_automation` in prose | readable, but see EC-F2 | source-verified |

## Trace

- **Public tool/action:** `set_automation` (`ruleType: 'overnight_work_continuation'`, optional `herdId`, optional `assetId`); cancel by `ruleId` or `cancel:true`.
- **Handler:** `operations.ts` order 59.5 invoke → stores `AutomationRuleState` in `state.automation.rules`.
- **Engine consumer:** `automation.ts#runNightAutomations` reads `state.automation.rules`, resolves via `assetForRule`, and executes the bound asset.
- **Persisted state:** `state.automation.rules[]`; invariant `state/invariants-advanced-systems.ts#assertAutomation` (unique id, known kind, boolean enabled, valid date, bounded trigger/amount).
- **Observation:** `get_automation_status.ruleAssets`; `observe-views.ts#projectAutomationView.rules` + `asset.ruleBound`; Night `AUTOMATION_RULE_ADVISORY` / `AUTOMATION_EXECUTED`.
- **Exact symbols:** `AUTOMATION_RULE_KINDS`, `assetForRule`, `assetsForRuleKind`, `boundAssetIdsForRules`, `set_automation`.
- **Evidence class:** source-verified.

## Post-remediation note (2026-12-30)

EC-F2 is implemented: the `AUTOMATION_RULE_ADVISORY` notice now carries a
branch-appropriate structured `enablingTool` (`buy_automation`,
`service_automation` or `set_automation`) and the code is in
`NOTICE_TOOL_BY_CODE`. Verified by
`tests/unit/engine/egg-collector-readiness.test.ts`
("EC-F2 structured advisory enabling tool", 3 tests).

