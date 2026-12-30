# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price

## Scope

Bunch-denominated cooler capacity, published holding temp/RH, hard cooling gate, nightly decay from persisted conditions, decay reaching price, no grain moisture logic on bunches.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `build_structure` kind `flower_cooler`; `manage_storage action=hold_flowers`; `get_storage_status` cooler readout |
| Reachable | pass | `FLOWER_COOLER_BUILD_SPEC` 2,400 bunches, 3.5 °C / 92.5% RH, 400,000c capital; `buildFlowerCoolerStructure` |
| Executed | pass | `holdFlowers` writes `storageStructureId` + setpoints; `advanceStoredCropQuality` runs in the Night agronomy pass |
| Effective | partial | `flowerCoolingGate` refuses/queues cuts without a serviceable cooler; capacity is checked only in `holdFlowers`, not at cut (F-02) |
| Observable | pass | `get_storage_status` + `flowerDecayProfile` (`nextGrade`, `decayPerDay`, penalties); `flowerCoolerAlerts` |
| Settled/durable | pass | `storageQuality.holdingTempC/Rh`, `lastFlowerDecayOrdinal`, `flowerQuality` persisted; invariants validate |
| Repeatable | pass | nightly decay idempotent per day ordinal; grade only moves down |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `build_structure` (`flower_cooler`), `manage_storage` (`action: hold_flowers`), `get_storage_status` | source-verified |
| Schema | `hold_flowers {lotId}`; caller `holdingTempC`/`holdingRhPct`/`grade`/`priceCents` echoed as `ignoredArgs` | source-verified |
| Registration | `src/farmbench/tools/registry/structures.ts` (line ~478), `.../storage.ts` (line 2299, 2598) | source-verified |
| Availability predicate | `flowerCoolingGate` (structure exists, not failed, condition > threshold); `flowerCoolerCapacityGate` (bunches) | source-verified |
| Handler | `holdFlowers`; `buildFlowerCoolerStructure` | source-verified |
| Engine mutation | `advanceStoredCropQuality` (flower branch) → `advanceFlowerQuality`; `flowerDecayProfile` read | source-verified |
| Scheduler/Night caller | `agronomy.ts#createAgronomySystem` night pass calls `advanceStoredCropQuality(inventory, clock, structures, state)` | source-verified |
| Persisted state/invariants | `InventoryStorageQualityState.{flowerQuality, holdingTempC, holdingRhPct, lastFlowerDecayOrdinal}`; `invariants-sensing-marketing-water.ts#validFlowerQuality` | source-verified |
| Observation/alert | `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices (`advanceFlowerEnterpriseNight`); cooler full/service alerts | source-verified |
| Ledger/NAV | cooler capital booking; nightly `FLOWER_COOLER_OPERATING_MEMO_PREFIX` energy/handling posts; grade downgrade shrinks quantity/value in place | source-verified |
| Exact symbols | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#FLOWER_COOLER_CAPITAL_CENTS`, `#buildFlowerCoolerStructure`, `#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `#flowerLotCoolingGate`; `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `#flowerDecayProfile`, `#NO_COOLER_TEMPERATURE_C`, `#NO_COOLER_RH_PCT`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight` | source-verified |

## Detail

- Ideal: 3.5 °C / 92.5% RH → `temperaturePenalty = 0`, `humidityPenalty = 0`, `decayPerDay = 1`; no-cooler fallback 24 °C / 55% RH → `temperaturePenalty = 3`, `humidityPenalty = 0.75` → `decayPerDay = 4.75` (fast).
- Decay-to-price: `advanceFlowerQuality` down-steps grade at 65% / 35% of initial vase life or 25% / 45% damage and forces `cull` at zero vase life or 75% damage; sale paths price `persistedFlowerSaleGrade` through `GRADE_DISCOUNTS`. A warm-held lot visibly earns less and is refused by the florist outlet (only the cull channel / disposal accepts it).
- Grain logic avoided: the flower branch returns before the storability/moisture/produce branches; `storageQuality.storability` is stamped 1 and grain moisture/test-weight are null.
- **CF-02 / F-02:** the cut gate checks only `flowerCoolingGate` (serviceability). A cut larger than the 2,400-bunch cooler succeeds; the excess bunches cannot be held (`COOLER_FULL`) and decay at 24 °C.

## Status

**Partially effective** — cold chain, nightly decay and decay-to-price are live; cut is not capacity-gated (F-02). Evidence: `source-verified`; runtime not probed.
