# Stage 6 — Premium cutting and grading

**Verdict: partially functional.** Repeated cuts, grade minting, bunch units and postharvest capacity work; holding conditions cannot be written for flower lots.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | repeated `harvest_field`, `build_postharvest_line`, `process_harvest_lot` | source-verified |
| Reachable | pass | cooler required for flower harvest (`flowerCoolingGate`), harvest lot, line capacity | source-verified |
| Executed | pass | `applyFlowerHarvestCompletion`, `flowerHarvestGrade` (`flower-quality.ts:56`), `buildPostharvestLine`, `processHarvestLot` | source-verified |
| Effective | pass | premium grade from cumulative quality minus infection, hail, frost, water stress, delay and heat; `FLOWER_GRADES` a/b/c/cull with shared discounts | source-verified |
| Observable | partial | grade and cull share visible; holding setpoints not writable (HI-2) | source-verified |
| Settled/durable | pass | graded lots with `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` = 7; one-time spoilage | source-verified |

## Trace

- Engine: `flowerHarvestGrade` (56), `evaluateFlowerQuality` (85), `advanceFlowerQuality` (153), `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`postharvest.ts:199`).
- Persisted state: flower quality snapshot, graded lots.
- Observation: flower desk, expiry notices.
- Ledger/NAV: line cost, cooler energy, inventory.

## Notes

Premium grade is earned through quality factors, so expensive inputs (climate, water, pollination, timely cut) do move grade. The missing writable holding conditions and the generic 7-day graded shelf life cap the "aggressive cooling" half of the strategy.
