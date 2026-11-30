# Stage 2 — Raw supply

**Verdict:** Fully functional. Real raw lots come from grown/harvested crop lots or an in-scope livestock `collect` with `unit:kg`; lots carry grade, provenance and withdrawal state.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Harvest → graded lot | harvest tools; `src/farmbench/engine/crop-quality.ts#gradeOf` | source-verified | pass |
| Raw milk/meat collect | `src/farmbench/tools/livestock/registry-livestock.ts` (`collect`, `unit:kg`) | source-verified | pass |
| Postharvest intake | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified | pass |
| Storage/inventory units | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | pass |

## Complete trace

- **Exposed / reachable:** supply tools registered once with kg units and lot ids; requires real harvested stand or live herd plus storage capacity.
- **Executed:** harvest/collect handlers create inventory lots with grade, units and `sourceHerdId` where relevant; source draw uses `consumeInventoryQuantity`.
- **Effective:** lot identity/grade/units/provenance persist and are consumed by processing; withdrawal state inherited by finished batches.
- **Observable/recoverable:** lot status tools expose provenance/withdrawal; rejections preserve retry.
- **Settled/durable / repeatable:** inventory value posts once; bounded lot ids/quantities; repeat cycles work.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
