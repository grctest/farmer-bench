# Stage 11 - Interaction with the crop and enterprise served

Verdict: **Partial** (source-verified). The flower harvest path books a real bunch lot with grade, storage quality, cooler holding data, nutrient export and per-cut labour, and the grade effect persists into sale settlement. The separate `cut_flowers` operation books nothing.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Harvest books grade and a stem/bunch lot | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `src/farmbench/engine/harvest.ts#harvestToInventory` (`FL-<orderId>`, `FLOWER_SALE_UNIT`, `flowerQuality`, `isFlowerGrade`) | source-verified | Pass |
| Cooler holding data stamped | `flowerCoolingGate` -> `holdingTempC`, `holdingRhPct` on the lot storage quality | source-verified | Pass |
| Per-cut labour booked | `postFlowerCutLabour` (line 1517) | source-verified | Pass |
| Repeat cuts tracked and final cut clears the stand | `flowerCutting` state (`cutsThisYear`, `expectedCutsPerYear`, windows) | source-verified | Pass |
| Grade survives into sale settlement | flower channels in `src/farmbench/tools/registry/market-channels.ts` read persisted flower quality (`persistedFlowerSaleGrade`) | source-verified | Pass |
| Cutting outside the two-crop scope refused | the flower harvest scope gate (stage 3) | source-verified | Pass |
| After the quality window is consequential | bloom/cut window logic in `flower-contract.ts`/`flower-quality.ts` feeds grade | source-verified | Pass |
| `cut_flowers` work order books the cut | no settlement branch | source-verified | **Fail** |
| Enterprise observation | `get_flower_enterprise_budget` (`src/farmbench/tools/registry/diversification.ts`) reads the persisted cut-labour postings and cooler ledger cost | source-verified | Pass |

## Trace

Harvest order completion -> cooler gate -> cut labour -> bunch lot -> sale channels -> flower enterprise budget. The `cut_flowers` order completes with no state change (stage 3).

## Findings

- `FC-H1`: the `cut_flowers` operation is a no-op shell while the real cut runs through `harvest`.
