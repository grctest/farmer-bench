# Verification — flower grading line

## Frame

Seed **7**, ruleset `standard`, default opening (cut-flower crop available, no grading line), horizon 365 days / 1460 ticks. Source-only: **no** `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, all finding evidence, every `src/farmbench/**` symbol citation |
| committed-artifact | `lat.md/flowers.md`, `lat.md/crop-operations.md` (design context only) |
| runtime-probed | None |
| historical | Stale prompt premise ("no flower grading line"), prior folders — used only for now-fixed list |

## Source symbols read (current)

`engine/postharvest.ts` (`POSTHARVEST_LINES`, `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`); `engine/value-added-processing.ts` (`PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`); `engine/flower-quality.ts` (`flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality`); `engine/flower-contract.ts` (`FLOWER_GRADES`, `FLOWER_SALE_UNIT`); `engine/grade-discounts.ts` (`GRADE_DISCOUNTS`); `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/crop-quality.ts:1019-1079`; `tools/registry/storage.ts#holdFlowers`; `tools/registry/crop-animal-expansion.ts` and `tools/registry/value-added-processing.ts` (tool entries); `tools/registry/market-channels.ts`, `markets.ts`, `markets-specialty.ts` (outlets); `engine/scoring.ts`, `engine/labor-system.ts:691-692`.

## Gap re-verification summary

| Prompt-claimed gap | Current source | Disposition |
|---|---|---|
| No flower grading line | `POSTHARVEST_LINES.flower_grading` live | **resolved** |
| No florist grades | a/b/c/cull in `flower-quality.ts`, `grade-discounts.ts` | **resolved** |
| Caller price possible | No caller price argument; ignored keys echoed | **resolved** |
| Bouquet unwired | `PROCESSING_LINES.bouquet` live | **resolved** |
| Nightly decay unwired | `advanceFlowerQuality` live via `advanceStoredCropQuality` | **resolved** |
| Cool/pack preserves grade | Separate `hold_flowers`, not bound to line | **open FG-02** |
| Cull unsellable | Only discounted, not blocked | **open FG-01** |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
