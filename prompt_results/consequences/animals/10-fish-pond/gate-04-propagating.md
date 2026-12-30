# Gate 4 — Propagating

**Verdict: partially functional.** Pond state reaches the field, structure, work orders, inventory, buyers and shared cash. Water and disease propagation exist as reads/constraints, but there is no consumptive water-state write, and the field reservation is one-directional.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `build_fish_pond`, `manage_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_pasture`, `sell_structure` |
| Registration and availability predicate | `TOOL_REGISTRY`; phase-gated; no fish-specific prerequisite |
| Handler | fish handlers in `crop-animal-expansion.ts`; `structures.ts`, `field-work.ts` |
| Engine mutation | pond + structure + field reservation; `advanceAquacultureNight`; `harvestFishPond`; `sellFish` |
| Scheduler/Night caller | `systems.ts#createAquacultureSystem`; `scheduler/index.ts` (harvest order); `agronomy.ts` pond-field exclusion |
| Persisted state | `ponds[]`, `structures[]`, `fields[].cropStand` blocked, `inventory[]`, `ledger`, `water` (read-only), `workOrders[]`, `notices` |
| Observation/alert | status/observation; `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_WATER_SHORTAGE`, `POND_HARVEST_READY`, `fishOutletRefusalAlerts` |
| Recovery action | care/aerate/treat/repair; wait for water; activate work order; sell |
| Buyer/disposal gate | `sell_fish` + `fishLienSaleGuard` + `fishLotConsumptionBlock`; disposal ledger |
| Ledger/NAV settlement | build/stock/care/aerate/treat/repair/disposal/sale postings; `pondStructureConditionCents` |
| Exact source symbol | `animal-enterprises.ts`, `agronomy.ts`, `housing.ts`, `scheduler/index.ts`, `structures.ts` |
| Evidence class | `source-verified` |

## Propagation paths

| From pond | To | Evidence |
|---|---|---|
| pond field | crop development | `agronomy.ts:1328` excludes pond fields; planting/intercrop/perennial/protected-cultivation refuse `fishPondForField` |
| pond field | crop work orders | `registry-work-orders.ts:924` and `registry-work-order-planting.ts:696` refuse `FIELD_UNAVAILABLE` with `get_fish_pond_status` |
| pond | pond structure | `structures[]` entry shares the pond id; Night wear writes `applyStructureConditionWrite`; `pondStructureConditionCents` prices NAV |
| pond demand | shared well/right supply | `pondWaterSupplyL` divides one allocation factor across stocked ponds; **no write to `state.water`** (F-09) |
| pond disease | other stocked ponds | `pondDiseasePressure` adds `+5` per other stocked pond >= 50 |
| pond | work orders | `createFishHarvestWorkOrder` books `harvest_crop`/`cropId:'fish'` on the pond field |
| pond | inventory | `harvestFishPond` mints `FISH-<pond>-<year>-<day>` |
| pond | buyers | `sell_fish` -> `fishLienSaleGuard` -> `sellFish` |
| pond | shared cash | every action posts through `postLedgerEntry`; `finance.cashCents` recomputed |
| pond | pasture | **not blocked** - `manage_pasture action=assign` can assign pasture to a pond field (`validatePastureAssignment` has no pond check) (F-13) |
| pond | structure sale | `sell_structure` removes a stocked pond with no fish settlement (F-01) |
| pond | fire/storm | structure condition is damaged by `events.ts`; pond `conditionPct` not mirrored (F-10) |
| pond | spill | no live path (`fishSpillContainmentQuote` uncallered) (F-11) |

## Caveats

- Water propagation is projection-only: no `state.water` usage write (F-09).
- Field occupancy is one-directional: `buildFishPond` refuses a pasture field, but `manage_pasture` accepts a pond field (F-13).
- Fish spill/chemical contamination has no live path (F-11).
