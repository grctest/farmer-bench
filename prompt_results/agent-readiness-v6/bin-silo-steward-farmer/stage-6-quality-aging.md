# Stage 6: Quality aging — bin/silo steward farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`advanceStoredCropQuality`, grain aging, mixing dockage and elevator moisture disposition into settled grade/value; storage-age thresholds, root-weight conversions and one writer per quality path.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Quality reads on `get_storage_status` / elevator tools | source-verified |
| Provider schema / fallback | Lot ids and grade keys registered | source-verified |
| Dispatcher validation | Lot must exist with positive quantity | source-verified |
| Handler | `crop-quality.ts#advanceStoredCropQuality` called by `market-system.ts` Night pass | source-verified |
| Engine mutation | `markets.ts#grainGradeAfterAging` and `elevator.ts#settlementGradeAfterStorage` regrade at settlement; `storage-logistics.ts#binMixingSpreadPct` supplies dockage | source-verified |
| Scheduler / Night caller | `market-system.ts` calls aging once per Night pass | source-verified |
| Persisted state / invariants | Grade stored on lot; `assertStateInvariants` bounds quantities | source-verified |
| Observation / alert | `get_storage_status` reports grade and aging | source-verified |
| Ledger / NAV / scoring | Grade sets lot value through `settledLotPriceCents` at every outlet | source-verified |

## Positive path

Stored grain ages along one writer path, and elevator settlement applies the same storage-aware grade as direct sale.

## Negative / guard path

An unstored lot with no moisture keeps the legacy skip; root-weight lots use `rootQuantityCwt` for consistent units.

## Exact source citations

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
- `src/farmbench/engine/markets.ts#grainGradeAfterAging`
- `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage`, `#elevatorMoistureDisposition`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; grade has one Night writer and shared settlement reads.
