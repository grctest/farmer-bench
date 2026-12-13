# Gate 4 - Propagating

Real paths must reach the field/structure, water sources, weather, work orders,
inventory lots, buyers and shared cash/labour.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night aquaculture pass; `harvest_fish_pond`; `sell_fish` |
| Registration/availability predicate | Stocked ponds; harvest order; fish lot |
| Handler | `advanceAquacultureNight`, `pondDiseasePressure`, `pondWaterSupplyL`, `harvestFishPond` |
| Engine mutation | Shared-water disease exposure from other ponds above the alert; water allocation shared across stocked ponds; structure condition mirrored; harvest mints an inventory lot; sale removes it |
| Scheduler/Night caller | `createAquacultureSystem` |
| Persisted state | Pond `diseasePressurePct`, `waterShortagePct`, structure condition, inventory lots, ledger |
| Observation/alert | `POND_DISEASE_ALERT` ("before shared water spreads it"), `POND_WATER_SHORTAGE` |
| Recovery action | Treat, repair, reduce stocking |
| Buyer/disposal gate | Fish lien guard; lot consumption gate |
| Ledger/NAV settlement | Harvest mints inventory value with no ledger; sale posts cash/livestock_sales |
| Exact source symbol | `animal-enterprises.ts#pondDiseasePressure` (:534-554), `#pondWaterSupplyL` (:460-499) |
| Evidence class | source-verified |

## Assessment

**Partial.** Disease pressure propagates between ponds through the persisted neighbour pressure (+5 per affected pond), and water is allocated across stocked ponds. The economic propagation is broken at harvest: the pond's stocking basis on the `livestock` account is not moved into the minted inventory lot (NEW-01), so cost and revenue do not meet in one lot.
