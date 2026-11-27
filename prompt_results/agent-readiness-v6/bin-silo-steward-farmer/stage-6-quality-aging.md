# Stage 6 — Quality aging

## Stage verdict

Partially functional. Grade aging, elevator moisture disposition and storage-loss arithmetic have live callers feeding settled value; one-writer-per-path was not disproven, and no runtime proof exists (source-verified; runtime not re-probed).

## Scope

Trace `advanceStoredCropQuality`, grain aging, mixing dockage and elevator moisture disposition into settled grade/value; verify storage-age thresholds, root-weight conversions and one writer per quality path.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Sale tools in `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; logistics in `#logisticsToolEntries`. | source-verified |
| Provider schema / fallback / aliases | Lot ids/quantity keys; caller-price rejected by engine. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Market/logistics sale invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (live caller `agronomy.ts:1268`), `#grainGradeAfterAging` (live caller `market-system.ts`), `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage`, `#elevatorMoistureDisposition`, `#inspectionDefectReveal`. | source-verified |
| Scheduler / Night caller | Night aging in `createAgronomySystem`; settlement at sale. | source-verified |
| Persisted state / invariants | `lot.grade`, `lot.qualityAge`, integer quantity; `assertStateInvariants`. | source-verified |
| Observation | `get_storage_status` grade/aging view. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

A stored lot ages a day in Night, `advanceStoredCropQuality` updates grade once, and `settledLotPriceCents` values the aged grade at sale.

## Negative / guard path

Root lots convert via `rootQuantityCwt` before valuation; an invalid grade or duplicated grade write would be caught by invariants, though no duplication was observed in current source.

## Citations

`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (:1268 caller in agronomy), `#grainGradeAfterAging`; `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage`, `#elevatorMoistureDisposition`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## Stage findings

No stage-specific defect confirmed (source-verified).
