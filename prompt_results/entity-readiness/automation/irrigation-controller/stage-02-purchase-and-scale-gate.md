# Stage 2 — Purchase and scale gate (`irrigation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `buy_automation` tool | `operations.ts` (853–896) | source-verified |
| Scale/cap/funds gates, id, single post | `automation-assets.ts#buyAutomationAsset` (142–220) | source-verified |
| 40 acres from real fields with pivot | `#scaleForAsset` (111–133), `needsPivot` filter (125–130) | source-verified |

## Complete trace

Ordered gates: `UNKNOWN_PRODUCT` (149), duplicate `ALREADY_INSTALLED` (154–161), `SCALE_NOT_MET` (`scaleForAsset < 40`, 162–164), `RECORD_CAP_EXCEEDED` (≥20, 165–167), `INSUFFICIENT_FUNDS` (168–170). No ledger write before all pass. Success mints `AUTO-ASSET-<n>` (172), posts equipment/cash once for 1,200,000¢ (179–195), and does **not** call `installGenerator` (that branch is generator-only, 212–218). The dryland-acre guard is the `pivotUniformityPct !== undefined` predicate (127–129), so a 40-acre non-pivot field cannot qualify. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 2 — Purchase and scale gate (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
