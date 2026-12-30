# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run and no fixed-seed dispatcher session was executed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Note |
|---|---|---|---|---|
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | yes | contains `curing` at line 134 |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | yes | line 785 |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | line 945 |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | yes | line 1299 |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | yes | line 211 |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | line 667 |
| `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood` | yes | yes | yes | line 1413 |
| `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` | yes | yes | yes | line 299 |
| `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_LINES` | yes | yes | yes | line 293 |
| `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_BATCHES` | yes | yes | yes | line 296 |
| `src/farmbench/engine/value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` | yes | yes | yes | line 403 |
| `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | yes | yes | yes | line 268 |
| `src/farmbench/engine/value-added-processing.ts#effectiveShelfLifeDays` | yes | yes | yes | line 633 |
| `src/farmbench/engine/value-added-processing.ts#decommissionProcessingLine` | yes | yes | yes | line 893 |
| `src/farmbench/engine/value-added-processing.ts#valueAddedLineForStructure` | yes | yes | yes | line 572 |
| `src/farmbench/tools/registry/value-added-processing.ts#build_processing_line` | yes | yes | no (handler name) | order 94 |
| `src/farmbench/tools/registry/value-added-processing.ts#process_value_added_batch` | yes | yes | no (handler name) | order 116 |
| `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` | yes | yes | no (handler name) | order 193 |
| `src/farmbench/tools/registry/value-added-processing.ts#dispose_expired_finished_good` | yes | yes | no (handler name) | order 326 |
| `src/farmbench/tools/registry/market-channels.ts#sell_direct` | yes | yes | no (handler name) | order 499 |
| `src/farmbench/tools/registry/markets.ts#sell_product` | yes | yes | no (handler name) | order 1372 |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | yes | yes | yes | line 47 |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS` | yes | yes | yes | line 185, = 7 |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | line 108 |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | line 508 |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | line 2922 |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | line 2853 |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | line 397 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | line 1141 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | line 83 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | line 5509 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | line 256 |
| `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | yes | yes | yes | line 1030, registered at `invariants.ts:168` |

## Source files cited

- `src/farmbench/engine/value-added-processing.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/labor-system.ts` — present (`advanceProcessingNight` at line 565)
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry/value-added-processing.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/markets-specialty.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present

## lat.md references read

`lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus `README.md` and `CHANGELOG.md`.

## Checked technical facts

| Fact | Result | Source |
|---|---|---|
| `PROCESSING_LINES.curing` values | matches prompt | `value-added-processing.ts:134-153` |
| `POSTHARVEST_LINES` lacks `curing` | confirmed (curing is a value-added line) | `postharvest.ts:47-105` |
| `MAX_PROCESSING_LINES` = 6, enforced in build and invariant | confirmed | `value-added-processing.ts:293, 801-803`; `invariants-extra.ts:1033-1040` |
| Build posts 6,800,000¢ structures/cash, NAV structure shares the line id | confirmed | `value-added-processing.ts:785-881` |
| Repeat build refused before posting | confirmed | `value-added-processing.ts:791-797` |
| Process consumes a real raw lot, 0.72 yield, `VAL-BATCH-*`/`VAL-LOT-*` | confirmed | `value-added-processing.ts:945-1290` |
| Caller price/grade not read; `quantity` not read | confirmed | `tools/registry/value-added-processing.ts:146-190` |
| `advanceProcessingNight` called from `labor-system.ts` | confirmed | `labor-system.ts:565` |
| 0.6 haircut past 90 days, cash-neutral ledger, `spoiled` flag | confirmed | `value-added-processing.ts:1299-1350` |
| `finishedGoodPriceCentsPerKg` = 3,000¢/kg and the same sale gate at both outlets | confirmed | `value-added-processing.ts:211-220, 667-720`; `markets.ts:183-300`; `market-channels.ts:540-560, 890-930` |
| Every outlet re-checks `finishedGoodSaleGate` | confirmed for `sell_direct`, `sell_product`, specialty settlement, limit orders, donation | `market-channels.ts:916`; `markets.ts:201,255`; `markets-specialty.ts:1007`; `market-system.ts:1793`; `community.ts:432` |
| Raw grade/value feed the batch | confirmed | `value-added-processing.ts:1105-1150` |
| Postharvest lines not product-gated | confirmed | `postharvest.ts:508-560` |
| `POSTHARVEST_PROCESSING_WINDOW_DAYS` bounds only the capacity map | confirmed | `postharvest.ts:185, 310-335` |
| Two emitted codes unregistered → `HARNESS_ERROR` | confirmed via `isKnownToolCode` | `value-added-processing.ts:985,1124`; `food-safety.ts:634`; `tool-codes.ts`; `dispatcher.ts:1615-1635` |
| Invariants + NAV count the line once | confirmed | `invariants-extra.ts:1030-1100`; `scoring.ts:884-895` |

## Summary

- Anchors checked: 33; all files and symbols present.
- Result-code check: `RESIDUE_HOLD_ACTIVE` = unregistered, `NO_PROVENANCE` = unregistered (F-04).
- lat.md references unresolved: 0.
- Runtime probes: none.

