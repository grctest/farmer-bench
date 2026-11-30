# Stage 7 — Power and load (`irrigation_controller`)

**Gate: fully functional (source-verified), with shared schema gap A-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 2 kW from profile | `automation-profiles.ts:117` → `automation-assets.ts#automationLoadKw` (259–267) | source-verified |
| Backup / grid gating | `#automationLoadWithinBackup` (270–274), `power-system.ts#powerAvailable` (155–164) | source-verified |
| Outage/fuel | `power-system.ts#reportGridOutage` (167–196), `#advancePowerNight` (232–281) | source-verified |

## Complete trace

Both the timer branch (447–473) and the asset loops (547, 601) gate on power. A grid-down farm without usable backup makes the timer emit `power_unavailable` + `IRRIGATION_POWER_UNAVAILABLE` naming `buy_automation`, and the asset loop emit `POWER_UNAVAILABLE`. `get_power_status` exposes load, reserve and enabling tools; `lowGeneratorReserveAlert` has live callers (`operations.ts:1039`, `observe-views.ts:2656`) — not test-only. **A-F1 [Low]:** `get_power_status` reads `generatedKwh` (1009) but the generated closed schema (`registry.ts#fallbackInputSchema` 256–269 + `input-schema-fallbacks.json#tools["get_power_status"]=["action"]`) omits it. See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
