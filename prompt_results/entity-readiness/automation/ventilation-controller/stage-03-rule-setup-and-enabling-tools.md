# Stage 3 — Rule setup and enabling tools (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Rule kinds include `frost_heater` | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (370–377) | source-verified |
| `set_automation` validates kind, scope and asset binding | `operations.ts#set_automation` (370–489) | source-verified |
| Asset resolves by `ruleKind` | `automation-assets.ts#assetForRule` (294–309) | source-verified |
| Unbound rule → advisory notice + enabling tool | `automation.ts#runNightAutomations` (531–545) | source-verified |

## Complete trace

- **Exposed:** `set_automation` accepts `ruleType`/`rule_type`/`kind`; `AUTOMATION_RULE_KINDS` = irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation, set_milking (six; the prompt's five are all present). Unknown kind → `VALIDATION_ERROR` with `allowed`.
- **Reachable/executed:** optional `assetId` is validated against `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind` (must equal `frost_heater`), rejects unknown ids and conflicting enabled rules (436–465), then persists an enabled rule with field/herd/asset scope and bounded `triggerPct`/`amount`.
- **Effective:** `assetForRule(state,'frost_heater', herdId, assetId)` finds the serviced matching asset; `boundAssetIdsForRules` (318–335) adds it to the executable set.
- **Observable/recoverable:** a rule with no serviced asset emits `no_execution_seam` plus `AUTOMATION_RULE_ADVISORY` naming `buy_automation` as the enabling tool (538–544); all saved labour hours are reported by `get_automation_status`.
- **Evidence:** source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 3 — Rule setup and enabling tools (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
