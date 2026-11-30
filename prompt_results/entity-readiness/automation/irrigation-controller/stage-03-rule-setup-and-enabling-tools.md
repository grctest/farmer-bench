# Stage 3 — Rule setup and enabling tools (`irrigation_controller`)

**Gate: pass with Medium gap I-F2.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `AUTOMATION_RULE_KINDS` includes `irrigation_timer` | `advanced-systems-state.ts` (370–377) | source-verified |
| `set_automation` validates + stores `assetId` | `operations.ts#set_automation` (436–487) | source-verified |
| Night timer branch never reads `rule.assetId` | `automation.ts#runNightAutomations` (397–521) | source-verified |

## Complete trace

- **Exposed/executed:** `set_automation` accepts `assetId` only when `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind === kind`; for an `irrigation_controller` this is `irrigation_timer`, so the binding is persisted (471).
- **Effective gap I-F2 [Medium]:** the timer branch of `runNightAutomations` (397–521) uses `rule.fieldId`, `triggerPct ?? 40`, moisture, `amount ?? 6` and `createWorkOrder`, but never reads `rule.assetId`; `boundAssetIdsForRules` explicitly skips `irrigation_timer` (`automation-assets.ts:323`). The accepted binding is inert and the advertised controller is never selected. See `findings-and-fixes.md`.
- **Observable/recoverable:** an unbound non-irrigation rule emits `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` naming `buy_automation` (531–545); the timer branch instead emits `needs_activation` for its work order (518).
- **Evidence:** source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 3 — Rule setup and enabling tools (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
