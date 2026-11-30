# Stage 9 — Observation and alerts (`generator_auto_transfer`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Status tools expose switch condition/reserve | `operations.ts#get_automation_status` (927–969), `#get_power_status` (1001–1057) | source-verified |
| Alerts have live callers | `observe-views.ts` (2695, 2656), `operations.ts` (960, 1039) | source-verified |

## Complete trace

`get_power_status` reports `power`, `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveNights`, `lowReserveAlert`, `exportQuote` and enabling tool `settle_power_export` (1031–1054). `get_automation_status` reports switch condition/due/load. The stale "test-only caller" claim is refuted for `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` — all have production callers in `operations.ts` and `observe-views.ts`. Note: the condition alerts exist but, per G-F1, never fire for the switch because it never wears. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 9 — Observation and alerts (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
