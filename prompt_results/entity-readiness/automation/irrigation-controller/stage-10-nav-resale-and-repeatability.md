# Stage 10 — NAV, resale and repeatability (`irrigation_controller`)

**Gate: pass with Low gap A-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital marked to condition once | `scoring.ts#automationCapitalCents` (220–229), NAV bucket (588, 620, 672) | source-verified |
| No cash-resale tool | grep: no `sell_automation` in `src/` | source-verified |
| Year stamps persist | `automation-assets.ts` (31–40), `#chargeAutomationAnnualMaintenance` (383–441) | source-verified |

## Complete trace

`automationCapitalCents` adds 1,200,000¢ × condition/100 into a single `automation` NAV bucket (line 672) included in totals (694, 717); no second structure/power posting of the same capital. A power-availability write-down (456) affects quality, not capital duplication. No `sell_automation` action exists → A-F3 [Low]. Year stamps make second-season maintenance idempotent and preserve rule/condition state; not re-run. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 10 — NAV, resale and repeatability (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
