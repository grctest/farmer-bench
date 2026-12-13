# Stage 2 - Grade routing: is cull stamped by the harvest path so a caller cannot relabel it?

## Probe

Command (not run in this source-only batch): seed 1, harvest a flower stand at low quality, read the stamped lot grade, then call `sell_direct { channel: 'florist_direct', lotId, grade: 'florist_a' }`. Seed 1. No observed result is claimed.

## Source inspected

- Harvest grade: `flower-quality.ts#flowerHarvestGrade` (`:55`), written into storage quality at `crop-quality.ts:895-905` (`flowerQuality: flower`, `grade: flower.grade`), and into the lot at `crop-completion.ts:1543` (`grade: quality.grade`).
- Sale-time grade: `market-channels.ts#directSaleEffectiveGrade` (`:164-200`) prefers `persistedFlowerSaleGrade` for flower lots; caller `grade`/`gradeId` are echoed as ignored (`:915-925`).
- `persistedFlowerSaleGrade` (`flower-quality.ts:240-254`) prefers the stamped lot grade, then the snapshot, and floors to `cull`.

## Assessment

Works: the harvest path stamps the grade and the sale path derives it from state; a caller label cannot upgrade it. No finding.

Runtime: not re-probed.
