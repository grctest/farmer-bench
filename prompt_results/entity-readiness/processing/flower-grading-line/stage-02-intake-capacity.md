# Stage 2 — Intake and capacity

**Verdict: Partial (works on the postharvest bench, not on an integrated line).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Exposed | `process_harvest_lot` (`field_work`, phase `M/A/E`), args `lotId`, `lineId`; no grade/price/quantity field. | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`:103-133`) | source-verified |
| Exposed (va) | `process_value_added_batch` (`field_work`, `M/A/E`), args `lineId`, `line_id`, `lotId`, `lot_id`, `packaged`; caller `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` echoed as `ignoredArgs`. | `tools/registry/value-added-processing.ts` (`:108-176`) | source-verified |
| Reachable | Needs installed line with `conditionPct > 0`, positive lot quantity, cash for labour/energy, no crop-share reservation. | `postharvest.ts#processHarvestLot` (`:506-547, 601-603`) | source-verified |
| Executed | Consumes `min(lotKg, remainingKg)`, converts back to native units; bunches stay whole via `kgToLotUnit` + integer floor. Over-capacity → `CAPACITY_EXCEEDED`; partial pass leaves raw lot alive. | `postharvest.ts:553-593, 662-669`; `value-added-processing.ts:956-1010` | source-verified |
| Executed (cull) | Value-added tool layer diverts a cull flower lot to paid disposal (`disposeFlowerLot`) instead of processing. | `tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` (`:39-82`) | source-verified |
| Effective | Graded lot records `sourceLotId`, `unit`, `quantity`, `grade`, `storageQuality` (flower snapshot), `gradedAt*`, 7-day shelf life. | `postharvest.ts#GradedLotState` (`:168-174`), graded lot mint (`:643-661`) | source-verified |
| Caller proof | Intake quantity derived from lot + capacity; `isFlowerLot` + `FLOWER_SALE_UNIT` gate rejects non-ornamental lots on `flower_grading` with `NON_ORNAMENTAL_LOT`; wrong unit `INVALID_UNIT`. | `postharvest.ts:549-555`; `flower-contract.ts#isFlowerLot` (`:74-82`) | source-verified |
| Recoverable | Specific codes: `UNKNOWN_ID`, `INVALID_QUANTITY`, `ALREADY_GRADED`, `PRECONDITION_FAILED` + `settle_crop_share`, `NON_ORNAMENTAL_LOT`, `INVALID_UNIT`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`. | as above | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Accepts only fresh bunches from the two flower crops | Yes (`isFlowerLot` + bunch unit), but no freshness/cut-date check at intake | `postharvest.ts:549-552` |
| Records source lot, stem quality, cut date | Source lot + `storageQuality` snapshot; **cut date not stamped** | `postharvest.ts:643-661` |
| Over-capacity / wrong crop refused specifically | Yes | `:550-593` |
| Caller cannot forge grade/quality/quantity | Yes | tool schemas + handler |
| Partially filled batch stops at stored boundary | Yes (`processedKg` day key + remainder lot) | `:557-593, 662-669` |
| Capacity denominated in bunches | **No** (kg/day) | profile tables |

**Fix:** FG-01/FG-02 — give the line a `capacityBunchesPerDay` boundary and stamp `cutDay`/source lot on intake; keep the existing whole-bunch consumption and specific refusal codes.
