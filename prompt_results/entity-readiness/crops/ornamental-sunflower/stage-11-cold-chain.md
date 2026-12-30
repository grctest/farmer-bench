# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price

**Stage verdict:** Fully functional.
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify a bunch-capacity cooler, a hard cooling gate at cut/sale, a nightly
temperature/humidity-driven vase-life decay, decay flowing into settlement
price, and no oilseed self-heating or 8–10% moisture rule on stems.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Cooler asset | `flower_cooler` in `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`; `FLOWER_COOLER_CAPITAL_CENTS = 400,000`; `FLOWER_COOLER_BUILD_SPEC` (capacityBunches 2,400, holdingTempC 3.5, holdingRhPct 92.5); `buildFlowerCoolerStructure`; `src/farmbench/tools/registry/structures.ts` `build_structure` kind enum includes `flower_cooler`; inspection via `infrastructure-service.ts#infrastructureDueDay` | source-verified |
| Hard gate at cut | `applyFlowerHarvestCompletion` (and zone commit) calls `flowerCoolingGate(state)`; no cooler → order queued with `COOLING_REQUIRED`, stand intact, `enablingTool: build_structure` or `repair_structure` | source-verified |
| Holding | `manage_storage action=hold_flowers` (`storage.ts#holdFlowers`): validates ornamental bunch lot, `flowerCoolingGate`, `flowerCoolerCapacityGate` (COOLER_FULL), writes `storageStructureId`, `holdingTempC`, `holdingRhPct`, `storedYearIndex`/`storedDay`; caller setpoints ignored | source-verified |
| Sale gate | `flowerLotCoolingGate(state, lot)` required in `sell_direct` and `settleFloristDemand`; unheld lot refused with `COOLING_REQUIRED` | source-verified |
| Nightly decay | `src/farmbench/engine/agronomy.ts` Night pass → `crop-quality.ts#advanceStoredCropQuality` (flower branch) → `flower-quality.ts#advanceFlowerQuality` from the linked cooler's persisted temp/RH; downgrades grade (% vase life / damage thresholds), shrinks bunch count, drops `valueCents` | source-verified |
| Decay → price | `persistedFlowerSaleGrade` is read by both `settleFloristDemand` and `sell_direct`'s `directSaleEffectiveGrade`; cooler failure (`flowerLotHoldingFailed`) forces cull; `advanceFlowerQuality` monotonic | source-verified |
| Warnings | `flower-enterprise.ts#advanceFlowerEnterpriseNight` raises `FLOWER_EXPIRY_DEADLINE` / `FLOWER_EXPIRED` notices within 2 days, mirrored to deadline wall | source-verified |
| No grain rules | flower `handling_class: ornamental`, `safe_storage_moisture_pct: null`, `test_weight_lb_per_bu: null`, quality overlay stamps null; `siloHeatingRisk`/wet-clock paths have no flower caller | source-verified |
| Invariants | storage-quality validator (`validFlowerQuality`, `handlingClass` union includes `ornamental`) | source-verified |

## Verified reality

- Cold holding immediately after cutting is enforced; a warm/dry/too-long hold
  visibly lowers the grade and the payable price.
- The earlier caveat that the lot was not linked to its cooler is **stale**:
  `holdFlowers` stamps `storageStructureId` (verified in current source).
- The cooler is bunch-denominated and capacity-gated on hold.
- No oilseed self-heating or 8–10% seed-moisture logic reaches stems.

## Notes

- The cooler **capacity** is not checked at harvest (F-08, stage 09).
