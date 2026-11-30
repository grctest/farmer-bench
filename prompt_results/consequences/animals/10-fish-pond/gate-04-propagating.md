# Gate 4 — Propagating

Consequences reach coupled fields, water sources, weather, work orders, inventory, buyers and shared cash/labor.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `build_fish_pond(fieldId, acres)` couples to a field; `harvest_fish_pond(workOrderId)` couples to the scheduler; `sell_fish(quantityLb)` couples to inventory. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Build refuses non-owned, energy/enterprise-occupied, already-ponded or undersized fields; harvest requires an active matching work order. | `src/farmbench/engine/animal-enterprises.ts#buildFishPond` lines 629-655, `#harvestFishPond` lines 802-820 |
| Handler | `createFishHarvestWorkOrder` creates `operation:'harvest'`, `effectData:{kind:'harvest_crop', cropId:'fish'}`, field and acres copied from the pond. | `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder` |
| Engine mutation | Shared cash is debited at build/stock/care and credited at sale; `careForFishPond` requires an available worker via `workerAvailable`, coupling ponds to labor. | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond` lines 931-940; `src/farmbench/engine/labor.ts#workerAvailable` |
| Scheduler/Night caller | Drought is derived from `dailyWeather(seed, day)`; hot/dry (`tMaxC >= 30`, `precipMm < 1`) adds `0.5` stress, coupling ponds to the climate stream. | `src/farmbench/engine/animal-enterprises.ts#pondDroughtSeverity`, `#advanceAquacultureNight` lines 498-501; `src/farmbench/engine/weather.ts#dailyWeather` |
| Persisted state | Water delivery reads `state.water.wells[].condition/capacityLpm` or `state.water.rights[].allocationMl/curtailmentPct`; shortage and delivered litres are written back to the pond. | `src/farmbench/engine/animal-enterprises.ts#pondWaterDeliveredL`, `#FishPondState` (fields `waterDeliveredLToday`/`waterShortagePct`) |
| Observation/alert | `POND_WATER_SHORTAGE` names the pond and the delivered-vs-demand litres, enabling a water-source investigation; a `ponds` observation view is published. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 581-586; `src/farmbench/engine/observe-views.ts` line 3610 |
| Recovery action | Care restores health only; no tool waits for water, repairs a well, or replaces a failed structure. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | Harvest mints `productId:'fish'` lots; alternate livestock sale outlets reject un-mapped `fish` (`isMappedLivestockProduct` false), and catalog channels list no `fish`/wildcard id. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#isMappedLivestockProduct` |
| Ledger/NAV settlement | Fish lots enter NAV through `lot.valueCents` in `computeNav`; pond structure enters through `structures[].resaleValueCents` and condition write-down. | `src/farmbench/engine/scoring.ts#computeNav` lines 541-549, `#environmentalQualityBreakdown` line 340 |

Real propagation paths exist for field occupancy, water rights/wells, weather, work orders, inventory, cash, labor and NAV. Propagation is narrow where seams are absent:

- **MISSING — pond-to-neighbor or pond-to-field contamination/fire/spill spread.** No fish effluent, feed-spill or smoke state couples a pond to neighboring fields.
- **MISSING — disease spread between ponds.** `advanceAquacultureNight` maps ponds independently; no cross-pond exposure term exists.
- **MISSING — water-source degradation caused by aquaculture.** Wells/rights are read-only inputs to `pondWaterDeliveredL`; the pond never writes their condition or curtailment.

Verdict: Partially functional
Evidence class: source-verified
