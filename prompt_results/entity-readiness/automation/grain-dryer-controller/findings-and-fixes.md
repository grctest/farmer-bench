# Findings and fixes — grain dryer controller (`grain_dryer_controller`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `drying.ts#MAX_DRYING_AIR_TEMP_C = 60` is published through `observability.ts`, `storage.ts` and `infrastructure.ts`; `planDryerBatch`/`dryerBatchFuelGallons` and heat-damage/mycotoxin paths consume it. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **D-F1 (Low, capacity/fuel rate fall back to provisional constants with no `state.dryer`) — RESOLVED:** `automation-effects.ts#autoGrainDrying:408-420` now returns `AUTOMATION_NO_DRYER` with `enablingTool:'manage_storage'` when `state.dryer === undefined`; the `?? PROVISIONAL_*` branches only cover individual missing fields on a registered dryer.
- **A-F1/A-F2/A-F3 — RESOLVED:** `generatedKwh` schema, `service_automation` enabling tool and live `sellAutomationAsset` are current.

## Verified as current (not findings)

`drying.ts#MAX_DRYING_AIR_TEMP_C = 60` is published through `observability.ts`, `storage.ts` and `infrastructure.ts`; `planDryerBatch`/`dryerBatchFuelGallons` and heat-damage/mycotoxin paths consume it.
