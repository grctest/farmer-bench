# Stage 03 — Batch processing and lot minting — postharvest lines

**Stage verdict:** Partially functional (source-verified)

A real raw lot is consumed into a dated `-GRADED` lot with unique ids, labour/energy posted and trim loss applied; the capitalized premium lacks a balancing leg (PH-01).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Real raw lot consumed | `engine/postharvest.ts:411-440` | source-verified | PASS — lot id, safe-integer quantity, capacity bound. |
| Unique graded id | `engine/postharvest.ts:476-484` | source-verified | PASS — suffix loop avoids duplicate inventory ids. |
| Trim loss / premium | `engine/postharvest.ts:456-472` | source-verified | PASS — keptKg and valuePremiumPct applied. |
| Labour/energy posted | `engine/postharvest.ts:521-530` | source-verified | PASS — labor/utilities debit, cash credit. |
| Premium balancing leg | `engine/postharvest.ts:462-465,521-530` | source-verified | FAIL — PH-01: NAV rises with no inventory/income posting. |
| Caller grade/price | `tools/registry/crop-animal-expansion.ts:104-111` | source-verified | PASS — handler reads only lotId/lineId. |

## Complete trace

1. Public tool: `process_harvest_lot {lotId,lineId}`.
2. Handler gates: `UNKNOWN_ID`, `NON_ORNAMENTAL_LOT` for flower bench, `INVALID_QUANTITY`, `INVALID_UNIT`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`.
3. Engine mutation: capacity counter, graded lot with `gradedAtYearIndex/Day` and 7-day life, partial raw lot retained, one cost posting.
4. Night caller: `advancePostharvestNight` from `labor-system.ts:692`.
5. Observation: `get_postharvest_status` discloses grade age; alerts name `sell_direct`.
6. Ledger/NAV: premium capitalized into lot value without inventory/income leg (PH-01).

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: PH-01. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **batch processing and lot minting**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
