# Stage 6 - Postharvest interaction

**Prompt claim.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

**Stage verdict: Partial - the raw lot's value feeds the batch, its quality does not; the postharvest chain is not applicable to a milk input.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Postharvest line ids are published | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`:45-102`) | source-verified | PASS (exists) |
| Processing window is 7 days for capacity counters | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:167`), used by `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Graded lots carry a dated life | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`:185`), stamped at `:590-593` | source-verified | PASS - a separate 7-day shelf life from the 7-day capacity window |
| A postharvest line can pre-process milk | `flower_grading` requires a flower lot (`:445-447`); other lines accept weight units through `lotQuantityKg` (`:448-452`) | source-verified | NOT APPLICABLE - milk is a livestock product, not a harvested crop lot; the cheese batch consumes the raw milk lot directly |
| Raw lot quality feeds the batch | `processValueAddedBatch` reads quantity, unit, productId, valueCents, source herd - never `grade`, `milkFatPct`, `milkProteinPct`, `scc` or `netPriceMultiplier` (`value-added-processing.ts:735-782`, `:890-910`) | source-verified | FAIL - CL-04 |
| Raw lot value feeds the batch | `consumedValueCents` from `source.valueCents` (`:868-877`) | source-verified | PASS |
| Caller label cannot feed the batch | tool echoes `grade`/price keys as ignored (`tools/registry/value-added-processing.ts:149-154`) | source-verified | PASS |
| Graded postharvest lots cannot be re-processed by the bench | `processHarvestLot` refuses `gradedAtYearIndex`/`sourceLotId`/`processedFromLotId` (`postharvest.ts:452-470`) | source-verified | PASS |

## Trace

For cheese the only in-scope interaction is the raw lot that the batch draws. A milk lot is minted by `manage_livestock collect` with `unit: 'kg'` (`registry-livestock.ts:1596-1606`, `:1921-1932`) and carries persisted milk quality (`grade`, `milkFatPct`, `milkProteinPct`, `scc`, `netPriceMultiplier`, `:2028-2065`). `processValueAddedBatch` ignores every one of those fields: the finished lot's grade is always `PROCESSING_LINES.cheese.grade` = `artisan` (`value-added-processing.ts:949-954`), and the register price is flat 8,500c/kg. Two milks of materially different quality therefore produce identical finished goods at identical prices; only the input cost differs (and the input cost itself is booked at catalog value, not at the component/SCC-adjusted settlement value, `registry-livestock.ts:1775-1781`).

The postharvest chain (`wash_pack` ...) applies to harvested produce and ornamental lots, not to milk, so its quality premiums cannot reach a cheese batch. It is documented here for completeness only.

## Findings

- CL-04 (Medium): raw-lot milk quality is not propagated to the finished lot or its price.
- CL-09 (Low): raw lots carry `origin.herdId`, not `sourceHerdId`; `lotSourceHerdIds` exists but is unused by the processing path.
