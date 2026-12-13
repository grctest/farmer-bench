# Stage 6 - Bunch grading and cooling

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** A dedicated florist grading line, bunch-preserving processing, a seven-day graded shelf life, one-time Night spoilage, and a capacity-bounded cooler with setpoint writes all exist. The dedicated cooler and grade table are present, so no absence finding is warranted.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `build_postharvest_line` | crop-animal expansion | `buildPostharvestLine` | line + structure | - | `postharvestLines` | `ALREADY_INSTALLED` | capital | `engine/postharvest.ts#POSTHARVEST_LINES`; `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| Exposed | `process_harvest_lot` | crop-animal expansion | `processHarvestLot` | graded lot | - | processed-day map | - | labour/energy | `engine/postharvest.ts#processHarvestLot` | source-verified |
| Exposed | `hold_flowers` | storage group | `holdFlowers` | lot cooler setpoints | - | lot storage quality | - | - | `tools/registry/storage.ts#holdFlowers` | source-verified |
| Reachable | cooler | `flowerCoolingGate`, `flowerCoolerCapacityGate` | - | refuses | - | structure | `COOLING_REQUIRED`, `COOLER_FULL` | - | `infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate` | source-verified |
| Effective | florist grade | `flower_grading` line grade `florist_a` | - | grade | - | - | - | premium | `postharvest.ts:90-100` | source-verified |
| Effective | stems -> bunches | `FLOWER_STEMS_PER_BUNCH` | `processHarvestLot` | native units preserved | - | - | - | - | `flower-contract.ts#FLOWER_STEMS_PER_BUNCH`; `postharvest.ts#processHarvestLot` | source-verified |
| Effective | shelf life | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` 7 | - | dated life | - | graded lot | expiry | write-down | `postharvest.ts:185, 592` | source-verified |
| Settled | Night ageing | - | `advancePostharvestNight` | one-time write-down | Night | processed map | expiry notice | cash-neutral | `postharvest.ts#advancePostharvestNight` | source-verified |
| Settled | cooler energy | - | - | 900 c/day base + handling | Night | structure | - | cash | `infrastructure-assets.ts:387, 667, 701` | source-verified |
| Effective | sale gate | - | `gradedLotSaleGate` | blocks expired | - | graded lot | - | - | `value-added-processing.ts#gradedLotSaleGate` | source-verified |
| Durable | invariants | - | `assertHistoryAndGradedLots` | validation | every tick | dated stamps | - | - | `state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |

## Trace

- `POSTHARVEST_LINES` publishes five lines including `flower_grading` (300 kg/day, 12 min/kg, 2 c/kg energy, +15% value, grade `florist_a`) (`postharvest.ts:45-101`).
- `processHarvestLot` consumes capacity in native lot units (flower bunches stay whole), charges labour and energy, trims by the line loss, upgrades grade, mints a collision-checked `*-GRADED` lot with a seven-day dated life, and refuses an already graded lot (`postharvest.ts#processHarvestLot`; `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`).
- `advancePostharvestNight` ages graded lots once past their life with a cash-neutral write-down, and `gradedLotSaleGate` blocks their sale after expiry (`postharvest.ts#advancePostharvestNight`; `value-added-processing.ts#gradedLotSaleGate`).
- Holding requires a serviceable cooler with capacity; `holdFlowers` writes cooler setpoints and the structure onto the lot and ignores caller temperature/humidity/grade/price (`infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`; `tools/registry/storage.ts#holdFlowers`).

## Findings

- **FL-03 (Low).** No separate flower NAV line exists (prior FF-05); flower lots are counted as inventory and stands as growing crops, so value is present but not broken out. This is a presentation choice, not an unvalued asset (`scoring.ts#computeDetailedNav`; `crop-valuation.ts#growingCropValueCents`).
