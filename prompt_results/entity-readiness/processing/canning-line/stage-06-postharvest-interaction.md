# Stage 6 - Postharvest interaction

**Prompt claim.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

**Stage verdict: Partial - value feeds the batch, quality does not, and an expired graded lot is still accepted.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Postharvest line ids published | `postharvest.ts#POSTHARVEST_LINES` (`:45-102`) | source-verified | PASS |
| 7-day processing window | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:167`) used by `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Graded shelf life is separate | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:185`), stamped `:590-593` | source-verified | PASS |
| Graded lot can be produced from produce | `processHarvestLot` (`:427-663`) | source-verified | PASS |
| Graded lot carries state-derived grade | `postharvestProduceGrade(lot, profile.grade)` reads persisted loss/bruise/chill (`:120-141`) | source-verified | PASS |
| Graded lot's quality feeds the canning batch | `processValueAddedBatch` reads only value/quantity; output grade is `preserved` (`value-added-processing.ts:890-960`) | source-verified | FAIL - CN-05 |
| Expired graded lot refused at intake | no `gradedSpoiled`/shelf-life gate in `processValueAddedBatch` (`:735-758`) | source-verified | FAIL - CN-03 |
| Graded lot sale gate exists at outlets | `gradedLotSaleGate` (`:444-470`) used at `sell_direct` (`market-channels.ts:851`) and community (`community.ts:437`) | source-verified | PASS - but the intake bypasses it |
| Caller label cannot feed the batch | ignored-arg echo (`tools/registry/value-added-processing.ts:149-154`) | source-verified | PASS |
| Graded lots cannot re-enter the bench | `postharvest.ts:452-470` | source-verified | PASS |

## Trace

A potato lot can be washed/packed into a `-GRADED` lot with a 7-day dated shelf life (`postharvest.ts:583-593`). At Night, an expired graded lot is written down 60% and stamped `gradedSpoiled: true` (`:676-742`); its sale is blocked (`gradedLotSaleGate`). `processValueAddedBatch`, however, accepts any positive-quantity produce lot by product id and consumes it, minting a fresh `processed_canning` lot with a 365-day life. That converts an expired, unsaleable lot into a saleable finished good - a shelf-life laundering path across the postharvest/value-added boundary. The graded lot's grade and storage loss also do not reach the canned output, which is always `preserved`.

## Findings

- CN-03 (High): expired/spoiled graded lots accepted as input.
- CN-05 (Medium): quality not propagated.
