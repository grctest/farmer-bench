# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price

**Stage question:** Is there a bunch-denominated cooler with holding temp/RH, a hard cooling gate after cutting, a nightly decay clock, and does decay reach the sale price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Cooler asset with capital cost | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `#FLOWER_COOLER_BUILD_SPEC` (2,400 bunches, 3.5 °C, 92.5% RH) | source-verified | confirmed |
| Cooler operating cost | `#FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY`, `#FLOWER_COOLER_BASE_HANDLING_CENTS_PER_DAY`, `#flowerCoolerOperatingCostCents` | source-verified | confirmed |
| Hard cooling gate at cut | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`flowerCoolingGate`; queues `COOLING_REQUIRED` with stand intact) | source-verified | confirmed |
| Gate checks capacity at cut | not called at cut; `flowerCoolerCapacityGate` is live only in `hold_flowers` and observations | source-verified | **CF-02 (Medium)** |
| Lot is linked to the cooler at cut | `heldStorageQuality` sets holding temp/RH but not `storageStructureId` | source-verified | **CF-02** |
| `hold_flowers` checks capacity and stamps the structure | `src/farmbench/tools/registry/storage.ts` ~1770-1810, ~2383 | source-verified | confirmed |
| Nightly flower decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` → `advanceFlowerQuality` | source-verified | confirmed |
| Decay uses linked cooler conditions when linked | `crop-quality.ts` ~1250-1290 | source-verified | confirmed |
| Decay uses stamped holding temp/RH when unlinked | same block (unlinked branch) | source-verified | confirmed |
| Failed cooler raises spoilage / forces cull | `#flowerCoolerSpoilageFactor`, `#flowerLotHoldingFailed` | source-verified | confirmed |
| Decay reaches price | `settleFloristDemand` prices `persistedFlowerSaleGrade(lot)` through `settledLotPriceCents` | source-verified | confirmed |
| Grain-bin moisture/self-heating not applied to bunches | flower handling class branches before bin logic | source-verified | confirmed |

## Trace

Cut → cooling gate (serviceable cooler required) → bunch lot with stamped holding conditions → Night `advanceStoredCropQuality` decays vase life by persisted temperature/RH and grade → sale prices the persisted grade.

## Gaps

- CF-02: without `storageStructureId` at cut, a cooler that fails after harvest does not downgrade the lot until the agent calls `hold_flowers`; and cut is not capacity-gated, so a lot larger than the cooler can still be minted. Medium.
- No runtime probe.
