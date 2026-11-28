# Stage 2 — Raw supply

**Verdict:** Fully functional. Real raw lots come from grown/harvested crop lots or an in-scope livestock `collect` with `unit:kg`; lots carry grade, provenance and withdrawal state.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Harvest → graded lot | harvest tools; `src/farmbench/engine/crop-quality.ts#gradeOf` | source-verified | pass |
| Raw milk/meat collect | `src/farmbench/tools/livestock/registry-livestock.ts#collect` (`unit:kg`) | source-verified | pass |
| Postharvest intake | `src/farmbench/engine/postharvest.ts#processHarvestLot:397` | source-verified | pass |
| Storage / inventory units | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481` | source-verified | pass |

## Complete trace

- **Exposed:** supply tools registered once with schemas admitting kg units and lot ids; no arbitrary raw-lot minting path found.
- **Reachable:** requires a real harvested stand or a live herd with milk/meat; storage requires capacity.
- **Executed:** harvest/collect handlers create inventory lots with grade, units and `sourceHerdId` where relevant; `consumeInventoryQuantity` draws real quantities.
- **Effective:** lot identity/grade/units/provenance persist and are consumed by processing; withdrawal state is inherited by finished batches.
- **Observable/recoverable:** lot status tools expose provenance and withdrawal; rejections preserve retry paths.
- **Settled/durable:** inventory value posts once; invariants bound lot ids/quantities.
- **Repeatable/economical:** repeat supply cycles work; no caller-forged lot identity found.
- No open finding in this stage.
