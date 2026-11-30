# Stage 2 — Separate IDs (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Flowers and oilseed sunflower have distinct crop ids, named varieties, and disjoint lot-id namespaces.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| distinct crop ids | `catalog/schemas.ts#CROP_IDS`/`FLOWER_CROP_IDS` (`:68`), oilseed `sunflower` distinct | source-verified | supported |
| named flower varieties | `catalog/data/varieties/varieties.json:95-127` | source-verified | **MX-04 fixed** |
| seed/acre rate | `catalog/seed-populations.ts#seedRateSeedsPerAcre` | source-verified | supported |
| disjoint lot namespace | flower `FL-${order.id}` (`crop-completion.ts:1306`) vs oilseed `L-${order.id}` (`crop-completion-harvest.ts:1081`) | source-verified | **MX-05 fixed** |
| flower provenance | `flower-contract.ts#isFlowerLot` (`:74`) via productId/handlingClass | source-verified | supported |

**Trace:** planting/harvest handlers stamp crop id, variety record, and lot prefix into the persisted lot; observation/provenance reads resolve them. Cross-lot confusion is rejected by unit/grade gates at sale (stage 6).

**Verdict: supported (MX-04/05 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
