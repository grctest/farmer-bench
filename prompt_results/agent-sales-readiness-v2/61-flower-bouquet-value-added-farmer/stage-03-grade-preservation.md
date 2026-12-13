# Stage 3 - Grade preservation: does the bouquet inherit the source grade and price below a sound one?

## Probe

Command (not run in this source-only batch): seed 1, process one `florist_a` lot and one `florist_c` lot on the same bouquet line, sell both, diff price. Seed 1. No observed delta is claimed.

## Source inspected

- Output lot grade (`value-added-processing.ts:936-950`): for a flower source with a non-null source grade, `grade: source.grade`; otherwise the line profile grade (`bouquet`/`wreath`). `storageQuality` is carried from the source for flower sources.
- Sale-time grade: `sell_product` finished path identifies a flower good (`isFlowerLot` via ornamental handling class, `isFlowerGrade`, or `storageQuality.flowerQuality`) and applies `persistedFlowerSaleGrade` + `qualityAdjustedPriceCents` (`tools/registry/markets.ts:191-205`). `sell_direct` does the same through `finishedGoodSaleGrade` (`market-channels.ts:148-161`, `:182`).
- Grade haircuts: `grade-discounts.ts#GRADE_DISCOUNTS` has florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65.
- Cull input: `disposeRefusedLotForProcessing` (`tools/registry/value-added-processing.ts:60-80`) disposes a cull flower lot at cost before the batch, so a cull bouquet is not produced through the tool.

## Assessment

Works: the finished bouquet inherits the source grade and the payable price is grade-adjusted, so a `florist_c` bouquet prices below a `florist_a` one. No finding.

Runtime: not re-probed.
