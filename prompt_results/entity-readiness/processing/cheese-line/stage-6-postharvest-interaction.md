# Stage 6: Postharvest interaction

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_postharvest_line`, `process_harvest_lot` | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`:46-90`), `#processHarvestLot` (`:500`) |
| Reachable | Installed postharvest line and a raw lot | same |
| Executed | `processHarvestLot` trims, upgrades grade and stamps a seven-day life | `:500+` |
| Effective | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` bounds the window | `:184`, `:319` |
| Observable | Graded lot id and dated life | same |
| Settled | Labour charged from the per-minute rate | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` |
| Repeatable | Already graded/processed lot refused | same |

## Trace and notes

- **F-04 (Medium):** the value-added batch consumes `source.valueCents` and the lot's raw quantity, but not a postharvest grade or storage quality except for flower lots (`value-added-processing.ts:1120-1128`). A wash/pack or cooler upgrade on the raw lot therefore does not change the cheese batch grade, so the postharvest investment is invisible to this line.
- The postharvest window (7 days) and the cheese shelf life (60 days) are independent clocks; a batch made from a graded lot inherits no postharvest expiry.

Findings: F-04.
