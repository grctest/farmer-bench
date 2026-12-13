# Stage 6 - Postharvest interaction

**Prompt claim.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

**Stage verdict: Partial - value and withdrawal feed the batch; quality does not; the postharvest produce chain does not apply to meat.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Postharvest line ids published | `postharvest.ts#POSTHARVEST_LINES` (`:45-102`) | source-verified | PASS |
| 7-day processing window | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:167`), `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Graded shelf life separate | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:185`) | source-verified | PASS |
| Postharvest can pre-process meat | lines accept weight units (`:448-452`) | source-verified | NOT APPLICABLE - postharvest lines are produce/ornamental packhouse lines; no meat line exists |
| Raw lot quality feeds the batch | `processValueAddedBatch` reads no meat grade (`value-added-processing.ts:735-782`, `:890-910`) | source-verified | FAIL - CU-04 |
| Raw lot value feeds the batch | `consumedValueCents` (`:868-877`) | source-verified | PASS |
| Withdrawal feeds the batch | inherited tick and matching probe (`:768-782`, `:896-899`) | source-verified | PASS |
| Caller label cannot feed the batch | ignored-arg echo (`tools/registry/value-added-processing.ts:149-154`) | source-verified | PASS |

## Trace

The curing batch draws a raw meat lot (e.g. `pork`) minted by `manage_livestock collect` with `unit: 'kg'` (`registry-livestock.ts:1596-1606`, `:1921-1932`). The lot's value and its herd withdrawal lineage reach the batch; its grade does not - the finished lot is always `cured` (`value-added-processing.ts:949-954`) at a flat 3,000c/kg. The postharvest produce/ornamental chain has no meat line, so its window and premium have no bearing on curing.

## Findings

- CU-04 (Medium): meat quality is not propagated to the finished lot or price.
- CU-09 (Low): `sourceHerdId` absent on collect lots; `lotSourceHerdIds` unused by processing.
