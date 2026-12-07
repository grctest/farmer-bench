# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price (`cut_flowers`)

## Stage question
Is there a bunch-denominated cooler with holding temperature/RH, a nightly decay clock driven by persisted condition, a hard cooling gate right after cutting, and does decay flow into the sale price? Is grain-bin moisture/self-heating logic kept away from bunches?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `build_structure`, `manage_storage action=hold_flowers` |
| Reachable | Pass | source-verified | build cooler, then hold |
| Executed | Pass | source-verified | Night `advanceStoredCropQuality` |
| Effective | Pass | source-verified | grade downgrade → price |
| Observable & recoverable | Pass | source-verified | cooler readout, enabling tools |
| Settled & durable | Pass | source-verified | `lastFlowerDecayOrdinal`, grade persist |
| Repeatable & economical | Partial | source-verified | capacity physical link gap |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Cooler spec: bunch capacity, 3.5 C, 92.5% RH | `src/farmbench/engine/infrastructure-assets.ts:344-362` | source-verified | true |
| Cooling gate (serviceability) | `infrastructure-assets.ts:409-468` | source-verified | true |
| Capacity gate in bunches | `infrastructure-assets.ts:470-...` (`flowerCoolerCapacityGate`) used by `hold_flowers` (`storage.ts:1325-1331`) | source-verified | true |
| Harvest hard gate exists (queues if no serviceable cooler) | `src/farmbench/engine/crop-completion.ts:1445-1478` | source-verified | true |
| **But** harvest does not check capacity and does not stamp `storageStructureId` | `crop-completion.ts:1479-1550` (only `holdingTempC/Rh` merged into storageQuality; no structure id) | source-verified | gap |
| Night decay reads stamped cooler by `storageStructureId` | `src/farmbench/engine/crop-quality.ts:1253-1290` | source-verified | true |
| Decay is a Night caller | `src/farmbench/engine/agronomy.ts:2139-2144` (`advanceStoredCropQuality` when phase night) | source-verified | true |
| Vase-life decay model (temperature/humidity penalties) | `src/farmbench/engine/flower-quality.ts:145-209` (`advanceFlowerQuality`) | source-verified | true |
| Grade downgrade reduces quantity and value | `crop-quality.ts:1291-1319` | source-verified | true |
| Price consumes persisted grade | `flower-quality.ts:240-255`; `flower-enterprise.ts:313-366` | source-verified | true |
| Grain self-heating/moisture not applied to flowers | `crop-quality.ts:1227-1232` branches flower before grain moisture logic | source-verified | true |
| Cooler failure after harvest downgrades lot | only if `storageStructureId` stamped; harvest leaves it unstamped, so `flowerLotHoldingFailed` returns false (`infrastructure-assets.ts:532-556`) | source-verified | gap |

## End-to-end trace
`build_structure` (`structures.ts:307`) → `buildFlowerCoolerStructure` → cooler+asset. `harvest_field` → `flowerCoolingGate` (serviceability only) → lot minted with `holdingTempC/Rh` copied from cooler but no `storageStructureId`. `manage_storage hold_flowers` → capacity gate → stamps `storageStructureId`. Night → `advanceStoredCropQuality` → `advanceFlowerQuality` → grade downgrade → storageLossPct → sale price.

## Source-verified specifics
- Decay-to-price is real: a Night downgrade changes `lot.grade`/`storageQuality.flowerQuality.grade`, which `persistedFlowerSaleGrade` then prices.
- Grain moisture/test-weight/self-heating paths are explicitly bypassed for ornamental handling class.

## Gaps
- **CF-COOL-01 (Medium):** the cut-time gate is not a capacity gate and does not physically link the lot to the cooler; a lot can harvest "cool" (temperature copied) while the cooler is full, and a post-harvest cooler failure does not propagate because `storageStructureId` is absent. Fix: in `applyFlowerHarvestCompletion`, call `flowerCoolerCapacityGate(state, bunches)` and stamp `storageStructureId: cooling.structureId` on the minted lot (or require `hold_flowers` before settlement), so `flowerLotHoldingFailed`/decay read the live cooler.
