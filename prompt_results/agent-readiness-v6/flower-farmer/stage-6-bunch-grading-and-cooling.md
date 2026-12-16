# Stage 6 — Bunch grading and cooling

**Verdict: partially functional.** Grading, decay and cooler gates are real, but the documented cooler-holding action for flower lots does not exist and graded shelf life is a single generic constant.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `build_postharvest_line`, `process_harvest_lot`, `build_structure` (flower cooler) | source-verified |
| Reachable | pass | harvest lot, serviceable cooler for holding | source-verified |
| Executed | pass | `buildPostharvestLine`/`processHarvestLot` (`postharvest.ts`), `advancePostharvestNight`, `flowerCoolingGate`/`flowerCoolerCapacityGate` (`infrastructure-assets.ts:435,506`) | source-verified |
| Effective | pass | graded lots minted with stems→bunches conversion, grade table and daily capacity; cooler capacity bounded; spoilage once | source-verified |
| Observable | partial | cooler capacity/condition alerts exist; holding setpoints are not writable for flower lots (FF-2) | source-verified |
| Settled/durable | pass | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` = 7 drives graded-lot shelf life; `advanceFlowerQuality` drives vase-life decay from holding conditions | source-verified |

## Trace

- Engine: `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`postharvest.ts:199`), `gradedLotSaleGate` (`value-added-processing.ts`), `consumeInventoryQuantity` (`storage-logistics.ts`), `flowerCoolingGate`, `flowerCoolerCapacityGate`, `buildFlowerCoolerStructure`, `advanceFlowerQuality` (`flower-quality.ts:153`), `flowerHarvestGrade` (56).
- Tool: `cropAnimalExpansionToolEntries`, `build_structure` (`structures.ts:364`).
- Persisted state: graded lots, cooler structure, `FlowerQualityState` (grade, turgor, stem length, blooms, damage, vase life).
- Observation: flower enterprise observation and expiry notices.
- Ledger/NAV: postharvest cost stack (labour, cooler, packing, cull loss).
- Symbols: `FLOWER_COOLER_CAPITAL_CENTS` = 400,000 (`infrastructure-assets.ts:368`), `FLOWER_GRADES`, `GRADE_DISCOUNTS`.

## Notes

- The graded-line shelf life (7 days) and the flower vase life are separate clocks: a lot can pass the graded gate while its vase life already forced a cull.
- FF-2: `lat.md/flowers.md` names `holdFlowers` writing cooler setpoints, but no such tool exists; `hold_flowers` is only an enabling-tool alias to `hold_produce`, and `produceHoldingProfileForCrop` filters `handling_class === 'produce'`, so ornamental flower lots are refused with `NON_PRODUCE_CROP`.
- Grade haircuts are shared with grain (`GRADE_DISCOUNTS`: 0/0.08/0.22/0.65), so an ungraded lot cannot settle at a default.
