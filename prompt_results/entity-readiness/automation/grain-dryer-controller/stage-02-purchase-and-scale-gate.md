# Stage 2 — Purchase and scale gate (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `buy_automation` public tool | `operations.ts` (853–896) | source-verified |
| Ordered gates, id, single post | `automation-assets.ts#buyAutomationAsset` (142–220) | source-verified |
| 60 acres from real fields | `#scaleForAsset` (111–133), `#scaleFor` (95–102) | source-verified |

## Complete trace

Gates: `UNKNOWN_PRODUCT` (149), `ALREADY_INSTALLED` (154–161), `SCALE_NOT_MET` (`< 60`, 162–164), `RECORD_CAP_EXCEEDED` (165–167), `INSUFFICIENT_FUNDS` (168–170). No ledger write before all pass. Success mints `AUTO-ASSET-<n>` (172), posts equipment/cash once for 900,000¢ (179–195); `installGenerator` is not called for this kind (212–218). Scale is the sum of `field.acres` from persisted state, not a caller value. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 2 — Purchase and scale gate (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
