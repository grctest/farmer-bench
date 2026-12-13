# Stage 6 - Postharvest interaction

**Prompt claim.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

**Stage verdict: Partial - value feeds the batch, quality does not, and an expired graded lot is still accepted.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Postharvest line ids published | `postharvest.ts#POSTHARVEST_LINES` (`:45-102`) | source-verified | PASS |
| 7-day processing window | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:167`), `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Graded shelf life separate | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:185`), stamped `:590-593` | source-verified | PASS |
| Graded lot produced from produce | `processHarvestLot` (`:427-663`) | source-verified | PASS |
| Graded lot grade from persisted quality | `postharvestProduceGrade` (`:120-141`) | source-verified | PASS |
| Graded quality reaches the freezing batch | `processValueAddedBatch` reads only value/quantity; output grade is `frozen` (`value-added-processing.ts:890-960`) | source-verified | FAIL - FZ-05 |
| Expired graded lot refused at intake | no `gradedSpoiled`/shelf-life gate (`:735-758`) | source-verified | FAIL - FZ-03 |
| Graded sale gate exists at outlets | `gradedLotSaleGate` (`:444-470`), `market-channels.ts:851`, `community.ts:437` | source-verified | PASS - bypassed at intake |
| Caller label cannot feed the batch | ignored args (`tools/registry/value-added-processing.ts:149-154`) | source-verified | PASS |
| Graded lots cannot re-enter the bench | `postharvest.ts:452-470` | source-verified | PASS |

## Trace

A produce lot can be washed/packed into a `-GRADED` lot with a 7-day dated life (`postharvest.ts:583-593`), then written down and stamped `gradedSpoiled` at Night (`:676-742`) with sale blocked. `processValueAddedBatch` accepts it anyway by product id, consumes it and mints a fresh `processed_freezing` lot with a 180-day life. The graded lot's grade, storage loss and bruise also never reach the frozen output, which is always `frozen`.

## Findings

- FZ-03 (High): expired/spoiled graded lots accepted.
- FZ-05 (Medium): quality not propagated.
