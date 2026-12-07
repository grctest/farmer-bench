# Gate 4 - Propagating

Real paths must reach field/structure, water sources, weather, work orders, inventory lots, buyers and
shared cash/labour.

| Trace item | Evidence |
|---|---|
| Field / structure | Pond reserves the whole field (1155-1167); structure created with capital basis (1202-1212) and wears each stocked Night (1007-1025). |
| Water | `pondWaterSupplyL` allocates wells/rights across all stocked ponds, drought-curtailed (480-519, 865-884). |
| Weather | `pondDroughtSeverity` reads live daily weather (466-472); oxygen reads heat/rain (532-547). |
| Disease | `pondDiseasePressure` adds shared-water exposure from other ponds over the alert threshold (554-574, 981-988). |
| Work orders | `createFishHarvestWorkOrder` books a `cropId:'fish'` harvest order (783-824); harvest requires an active matching order (1326-1344). |
| Inventory / buyers | Harvest mints a `fish` lot (1388-1399); `sellFish` is the sole outlet (1574-1670). |
| Shared cash/labour | All actions post cash; care/aerate/treat require an available worker (593-602, 655-664, 1489-1498). |

## Verdict: Partially functional
Propagation through shared water, shared disease, structures, weather, work orders and cash is real. There is no fish buyer/channel entity and no labour-hour deduction, so those spread paths are thin (see F8).
