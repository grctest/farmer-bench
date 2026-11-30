# Stage 2 — Purchase and scale gate (`generator_auto_transfer`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `buy_automation` tool | `operations.ts` (853–896) | source-verified |
| Ordered gates; `installGenerator` on success | `automation-assets.ts#buyAutomationAsset` (142–220), call at 212–218 | source-verified |
| `installGenerator` adds kW/fuel/auto-transfer | `power-system.ts#installGenerator` (322–366) | source-verified |

## Complete trace

Gates: `UNKNOWN_PRODUCT` (149), duplicate `ALREADY_INSTALLED` (154–161), `SCALE_NOT_MET` with `minScale:0` (`< 0` never true, so no scale gate), `RECORD_CAP_EXCEEDED` (165–167), `INSUFFICIENT_FUNDS` (168–170). Success mints `AUTO-ASSET-<n>` (172), posts equipment/cash once for 2,800,000¢ (179–195), then — only for this kind — calls `installGenerator(purchased, 20, 200)` (212–218), which adds capacity, fuel and `autoTransfer:true` to persisted power state (332–365) while preserving export-meter fields. Distinguished from the infrastructure `generator` asset: no infrastructure record is created by this purchase. Failed purchase posts nothing. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 2 — Purchase and scale gate (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
