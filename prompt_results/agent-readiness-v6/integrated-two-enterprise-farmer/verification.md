# Verification - integrated two-enterprise farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Verified in source

| Check | Result |
| --- | --- |
| Domain coexistence | `src/farmbench/engine/active-domains.ts:11-35` |
| Canonical system order and fixed set | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `systems.ts#createStandardSystems`, `#standardSystemNames` |
| Shared capacity | `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/index.ts#runScheduler` |
| Forage lot creation | `engine/forage.ts#applyForageWorkOrderCompletion` (1223-1329) |
| Cattle ration and feed path | `engine/livestock-ration.ts#SPECIES_RATIONS` (69-95); `tools/livestock/registry-livestock.ts:513-1110` |
| Growth from reserve | `engine/livestock-tick.ts:536-568` |
| Grazing rest and N credit | `engine/intercropping.ts#grazeCoverCrop` (255-340) |
| Manure nutrient ledger | `engine/manure-application.ts#calculateManureNutrients`; `tools/registry/manure.ts:216-800` |
| Manure storage Night | `engine/finance-system.ts:198`; `engine/manure-storage.ts#advanceManureStorageNight` |
| Pollination consumption (F19-01) | `engine/agronomy.ts:1369-1379`; `engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `engine/phenology.ts:690-730` |
| Honey harvest and sale | `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`; `registry-livestock-sales.ts#sellLivestockProduct` |
| Forage budget projection (F19-02) | `engine/forage.ts:1486-1592`; `engine/livestock-nutrition.ts:39-59` |
| Forage alert metadata (IG-01) | `engine/forage.ts:1595-1650` |
| Manure application cost (IG-02) | `tools/registry/manure.ts:851-856,700-716` |
| Sale gates and lot identity | `engine/lender.ts#lienSaleGuard`; `engine/storage-logistics.ts#consumeInventoryQuantity`; `engine/market-sale-paths.ts#settledLotPriceCents` |
| Combined NAV and scoring | `engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun`; `engine/state/nav.ts#detailedNavSync` |

## Not verified

- No dispatcher probe and no 365-day run.
- No feed, manure application, grazing, harvest or sale was executed.
- Whether the two-enterprise loop is profitable, or which enterprise starves the other under a real seed.
- Whether F19-02's projection matches actual herd consumption in a run.

## Environment limitations

- `lat` CLI not on `PATH`; design docs were read directly.
- Batch rules forbid the test suite and check chain.

## Evidence summary

Strongest: shared tick/scheduler/ledger and the singular manure nutrient path.
Weakest: the forage budget projection and any runtime or profitability claim.
