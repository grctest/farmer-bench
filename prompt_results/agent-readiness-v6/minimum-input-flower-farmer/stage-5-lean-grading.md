# Stage 5 — Lean grading

**Verdict: partially functional.** A no-line path exists through direct harvest grading, but the cooler gate and the single graded shelf life limit the lean model.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `process_harvest_lot`, optional `build_postharvest_line` | source-verified |
| Reachable | partial | flower harvest needs a cooler first (MI-1); a harvest lot can be graded without a line | source-verified |
| Executed | pass | `processHarvestLot` (`postharvest.ts`), `advancePostharvestNight`, `gradedLotSaleGate` (`value-added-processing.ts`) | source-verified |
| Effective | pass | grade ladder applies the same discounts; skipped inputs show in the harvest grade (infection/stress/heat) | source-verified |
| Observable | pass | grade, cull share, shelf life, cooler readouts | source-verified |
| Settled/durable | pass | graded lots persist with `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` = 7; one-time spoilage | source-verified |

## Trace

- Engine: `processHarvestLot`, `buildPostharvestLine`, `advancePostharvestNight`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`postharvest.ts:199`), `gradedLotSaleGate`, `consumeInventoryQuantity` (`storage-logistics.ts`).
- Persisted state: graded lots, shelf life stamp, storage quality.
- Observation: storage desk and flower observation.
- Ledger/NAV: line build cost if used; inventory value.

## Notes

A positive-quantity graded lot can be sold. Lower grade from withheld inputs is priced through `GRADE_DISCOUNTS`, so the min/max trade-off is visible. The absence of a flower-specific graded shelf life (MI-5) means a low-grade flower lot and a grain lot expire on the same 7-day clock, independent of cooler presence.
