# Stage 6 - Postharvest interaction

**Prompt claim.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

**Stage verdict: Partial - quality reaches the graded lot; expiry does not gate downstream processing.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Postharvest line ids published | `postharvest.ts#POSTHARVEST_LINES` (`:45-102`) | source-verified | PASS |
| 7-day processing window | `:167`, `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Raw lot quality reaches the graded lot | `postharvestProduceGrade(lot, profile.grade)` reads persisted `storageLossPct`, `bruisePct`, `chillingPct` (`:120-141`, `:583-587`) | source-verified | PASS |
| Flower grade is preserved, not invented | `flowerLot ? (lot.grade ?? snapshot.grade ?? 'florist_c') : ...` (`:583-586`) | source-verified | PASS - but the bench never assigns a/b/c (PH-04) |
| Caller grade cannot upgrade | no grade argument is read; only lot state (`:583-587`) | source-verified | PASS |
| Postharvest line capacity is per line per day | `processedKg[dayKey][lineId]`, 7-day window, three-key cap (`:483-520`, `:294-330`) | source-verified | PASS |
| Graded output can feed value-added processing | `processValueAddedBatch` accepts any positive produce lot by product id (`value-added-processing.ts:735-758`) | source-verified | FAIL - PH-03: it never consults the graded shelf life |
| Graded output cannot re-enter the bench | `postharvest.ts:452-470` | source-verified | PASS |

## Trace

A raw potato lot enters `processHarvestLot`: grade is computed from the lot's persisted storage quality (post-harvest truth, never a caller label), trim loss reduces quantity, and a premium is capitalised. The output keeps `productId: potato` and `unit: kg` with a `-GRADED` id and a 7-day shelf life. That lot can then be sold (gated at `sell_direct`), disposed of after Night, or - because the value-added intake only checks product family - fed into canning/freezing even after it has expired, which mints a fresh long-shelf-life finished good.

## Findings

- PH-03 (High): expired graded lots are accepted into value-added processing.
- PH-04 (Medium): the flower grading bench preserves the source grade instead of sorting a/b/c.
