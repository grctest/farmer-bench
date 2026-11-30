# Stage 6 — Condition decay and service (`irrigation_controller`)

**Gate: mechanics pass; tuning asset cannot earn wear (consequence of I-F1).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| −1/working night; worn-out undefined | `automation-assets.ts#useAutomationAsset` (227–250) | source-verified |
| Restore 100 for 90,000¢ | `#serviceAutomationAsset` (444–485) | source-verified |
| Due threshold 10% | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (488) | source-verified |
| Alerts name `service_automation` | `#automationAssetConditionAlerts` (566–593) | source-verified |

## Complete trace

`executeAutomationAsset` wears an asset only when `didWork` (`automation.ts` 134–140). Because `autoIrrigationTuning` is unreachable (I-F1), an irrigation_controller bound only to an `irrigation_timer` rule never executes an effect and therefore never decays — its condition stays 100 and no `AUTOMATION_SERVICE_DUE` alert can fire from that path. If I-F1 is fixed, the standard decay/service loop (identical to other assets) applies: `serviceAutomationAsset` posts 90,000¢ once and restores to 100; `assetForRule` excludes worn assets (304). Alerts are live via `operations.ts#get_automation_status` (959–960) and `observe-views.ts` (2695) — not test-only. Year-boundary maintenance posts once (383–441, called at `automation.ts:390`). Evidence: source-verified; runtime not probed.

No independent finding; the inert service obligation is a consequence of I-F1.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
