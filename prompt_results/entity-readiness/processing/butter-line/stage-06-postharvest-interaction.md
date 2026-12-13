# Stage 6 - Postharvest interaction

**Prompt claim.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

**Stage verdict: Partial - value feeds the batch, quality does not; the postharvest chain does not apply to milk.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Postharvest line ids published | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`:45-102`) | source-verified | PASS (exists) |
| Processing window 7 days | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:167`) used by `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Graded lots have a dated life | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`:185`), stamped `:590-593` | source-verified | PASS - a separate 7-day shelf life |
| Postharvest can pre-process milk | lines accept harvested crop lots via `lotQuantityKg` (`:448-452`) | source-verified | NOT APPLICABLE - milk is a livestock product, not a crop lot |
| Raw lot quality feeds the batch | `processValueAddedBatch` never reads milk grade/fat/protein/SCC (`value-added-processing.ts:735-782`, `:890-910`) | source-verified | FAIL - BL-04 |
| Raw lot value feeds the batch | `consumedValueCents` (`:868-877`) | source-verified | PASS |
| Caller label cannot feed the batch | `ignoredArgs` echo (`tools/registry/value-added-processing.ts:149-154`) | source-verified | PASS |
| Graded lots cannot be re-run at the bench | `postharvest.ts:452-470` | source-verified | PASS |

## Trace

The butter batch draws a raw milk lot minted by `manage_livestock collect` with `unit: 'kg'` (`registry-livestock.ts:1596-1606`, `:1921-1932`), carrying persisted milk quality (`:2028-2065`). `processValueAddedBatch` discards that quality: the finished lot is always `artisan` (`value-added-processing.ts:949-954`) and the register is flat 9,500c/kg. The postharvest produce/ornamental chain cannot reach a milk lot, so its 7-day window and premium have no bearing on butter.

## Findings

- BL-04 (Medium): milk quality is not propagated to the finished lot or price.
- BL-09 (Low): `sourceHerdId` absent on collect lots; `lotSourceHerdIds` unused by processing.
