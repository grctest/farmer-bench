# Stage 11 — Cold chain: holding conditions, decay and decay-to-price

**Result: fully functional** (CF-A7 Low — capacity not checked at cut). Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `build_structure` (`structureKind:'flower_cooler'`, `tools/registry/structures.ts`), `manage_storage action=hold_flowers` (`storage.ts#1758`), `get_storage_status`, `sell_direct`, `repair_structure`. |
| Exposed / schema | `build_structure` has a closed schema (`flower_cooler` among allowed kinds); `hold_flowers` ignores caller temperature/humidity/grade/price keys (`storage.ts#1814-1821`). |
| Reachable | `buildFlowerCoolerStructure` posts capital and creates a bunch-denominated structure (`capacityUnit:'bunch'`, `bunchCapacity:2400`, holdingTempC 3.5, holdingRhPct 92.5) linked to a service-tracked asset; `flowerCoolingGate` refuses holding with `COOLING_REQUIRED` (no cooler → `build_structure`, unserviceable → `repair_structure`). |
| Handler / engine | `holdFlowers` writes the cooler's setpoints and `storageStructureId` onto the lot after `flowerCoolerCapacityGate` (COOLER_FULL). `flower-quality.ts#advanceFlowerQuality` decays vase life/turgor/damage by persisted temperature and RH (12 C / 70% defaults; no-cooler 24 C / 55%), downgrading at 35%/65% of initial vase life or 45%/25% damage, and forcing cull at zero vase life / 75% damage. |
| Night caller | `crop-quality.ts#advanceStoredCropQuality` (1264-1358) is the single decay writer, called from `agronomy.ts#2196` and `market-system.ts#createMarketSystem`; it reads the linked structure's `holdingTempC`/`holdingRhPct`/condition, stamps `lastFlowerDecayOrdinal`, and regrades/quantises the lot in place. |
| Decay-to-price | `settleFloristDemand` uses `persistedFlowerSaleGrade(lot)` (decayed by Night) and `flowerLotHoldingFailed` → cull; `settledLotPriceCents` applies the florist haircut, so a warm-held lot earns strictly less. `valueCents` is haircut by `keep` at each decay step. |
| Grain-path guard | `flowerLotMassPathRefusal`/`bushelOnlyLotBlock` refuse flower lots on bin/moisture/self-heating paths; `advanceStoredCropQuality` routes ornamental lots to `advanceFlowerQuality`, never US-number/rote labels. |
| Persisted state / invariants | `lot.storageQuality.{flowerQuality, holdingTempC, holdingRhPct, storedYearIndex, storedDay, lastFlowerDecayOrdinal}`, `storageStructureId`, structure `bunchCapacity/condition`; storage invariants validate. |
| Observation / alert | `get_storage_status` publishes flower lots with vase-life remaining, grade, holding setpoints and enabling tools; `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices via `advanceFlowerEnterpriseNight`; officer alerts for unserviceable cooler (`observe-alerts.ts#2675`). |
| Ledger / NAV | Cooler build posts capital; `flowerCoolerOperatingCostCents` posts nightly energy/handling (`FLOWER_COOLER_OPERATING_MEMO_PREFIX`); NAV counts the structure at conditioned resale basis. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Bunch-denominated cooler with holding temp/RH/capacity | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC/#flowerCoolerStructures/#buildFlowerCoolerStructure` | source-verified |
| Nightly decay driven by persisted temp/RH | `flower-quality.ts#advanceFlowerQuality`; `crop-quality.ts#advanceStoredCropQuality` (live from agronomy + market-system) | source-verified |
| Hard cooling gate | `flowerCoolingGate` in `applyFlowerHarvestCompletion` (queues `COOLING_REQUIRED`) and `holdFlowers`/`sell_direct` | source-verified |
| Decay reaches sale price | `flower-enterprise.ts#settleFloristDemand` persisted grade; `settledLotPriceCents` grade haircut | source-verified |
| Grain moisture/self-heating not applied to bunches | `market-sale-paths.ts#bushelOnlyLotBlock`, `advanceStoredCropQuality` ornamental branch | source-verified |
| Capacity gate live — but not at cut | `storage.ts#1803` and `observe-alerts.ts#2687`; absent in `crop-completion.ts#1459` | source-verified |

**Finding CF-A7 (Low)** — cooler capacity gate is not applied at cut booking/completion.
Exact fix in `findings-and-fixes.md`. Cooler capacity (2,400) also contributes to CF-A2.
