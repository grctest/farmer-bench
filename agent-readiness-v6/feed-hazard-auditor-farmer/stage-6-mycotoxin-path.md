# Stage 6 — Mycotoxin path (feed-hazard auditor)

## Stage verdict

**Partially functional.** Storage risk is computed and read on both observation and sale paths; grain temperature is a fixed default and there is no pre-feed assay action.

## Scope

`get_storage_status` and `manage_storage` through wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging, feed use and sale-side quality; state-driven rather than caller-labelled outcomes.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_storage_status` in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `manage_storage` in `src/farmbench/tools/registry/storage.ts#storageToolEntries` | source-verified |
| Provider schema / aliases | Read-only status; `manage_storage` accepts `lotId`, `targetMoisturePct`, `availableHours` etc. | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `observability.ts:170` calls `src/farmbench/engine/drying.ts#preSaleStorageRiskView`; `storage.ts#manageStorage` dry/aerate branches | source-verified |
| Engine mutation | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` called by `src/farmbench/engine/agronomy.ts#createAgronomySystem:1294` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem:227,302,330` advances clocks, spoilage and heating on the sale side | source-verified |
| Persisted state / invariants | Lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `storageQuality`; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts:342-369` publishes `mycotoxinRiskIndex`, `siloHeatingRisk`, `sampleGradeSuspected` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries:1029` (inline `settle_elevator` handler) and `src/farmbench/tools/registry/markets-tool-sell-spot.ts` read `mycotoxinRiskIndex`; lot value feeds scoring | source-verified |

## Positive path

A wet lot accrues `wetHoldingHours`; `grainStorageRiskReadout` derives index, heating, next-day spoilage and sample-grade suspicion from persisted lot fields; night market-system applies `failedStorageSpoilageFactor` and `siloHeatingRisk`; sale tools apply the same index.

## Negative / guard path

`grainStorageRiskReadout` defaults `grainTemperatureC = 25` (also in `observe-views.ts`), so the index is not driven by live weather. Lots with no `moisturePct` return status `unknown` and a zero index rather than a conservative suspect flag.

## Citations

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/engine/observe-views.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FH-77-7 — Medium — grain temperature is hardcoded to 25 C in the readout; drive it from `weather`/`storageAirForDay` so weather state, not a default, sets the index.
- FH-77-5 — Medium — the feed-time path does not consume `mycotoxinRiskIndex` before feeding; wire the readout into `assessFeedHazard` inputs.
