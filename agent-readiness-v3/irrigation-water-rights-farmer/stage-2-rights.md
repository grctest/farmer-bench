# Stage 2 — Rights

Acquiring a right within annual limits, enforcing the cap, and reliable-flow/drought math (`prompt` section 3.2; `lat.md/land-water#Water rights`, `lat.md/catalog-domains#Catalog domains#Water, sensors, and contracts`).

## Intended behavior

`lat.md/land-water:21-23` says rights cap annual volume and well flow and price pumping: `[[src/farmbench/engine/water-rights.ts#acquireWaterRight]]` grants rights, `[[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]]` gates watering, with provisional `DEFAULT_ANNUAL_LIMIT_ML`, `DEFAULT_WELL_FLOW_LPM`, `DEFAULT_ENERGY_KWH_PER_ML`. The prompt also names `waterSourceDroughtAvailability` and `waterSourceReliableFlowLpm`, which actually live in `[[src/farmbench/catalog/water.ts]]` (not `water-rights.ts` - a doc/prompt path mismatch, but the symbols exist).

## What works now (seed 1)

- **Purchase path is real.** `buy_water_right` (`src/farmbench/tools/registry/water.ts:59`) validates field/source/acres/years, checks funds, calls `acquireWaterRight`, posts a `land`/`cash` ledger entry and debits cash. Probe: `domestic_well` -> `OK`, `costCents 117500`, right `annualLimitMl 25`, well `capacityLpm 150`; `river_surface_right` -> `OK`, `costCents 282000`, `annualLimitMl 80`, `capacityLpm 420`. Both replace the single per-field `WR-F-001`/`WELL-F-001` record.
- **Annual cap is enforced twice.** `checkIrrigationFeasibility` (`water-rights.ts:317-331`) returns `WATER_RIGHT_EXCEEDED` when `mm > remainingRightMm`; `applyIrrigateCompletion` (`water-rights.ts:778-793`) clamps applied mm to `remainingRightMl` and to well capacity, records an `irrigation_allocation` violation on over-request, and increments `usedMl` (`water-rights.ts:859-863`).
- **A free implied right exists on the starting parcel.** `parcelSupportsIrrigation` (`water-rights.ts:63`) accepts `home_yard`/`irrigation_pivot`; `home_place_40` has `home_yard` (`catalog/data/parcels.json:12`), so `ensureFieldWater` lazily creates a default right with `annualLimitMl 25` and a **3000 LPM** well on first irrigation. Probe confirmed `irrigate_field` on a fresh run created exactly that right/well.

## What is broken or missing now

- **IW-05: buying a right can make the farm much worse off.** The purchasable `domestic_well` carries `max_flow_lpm: 150` (`catalog/data/water/water.json:8`) while the free implied right is `DEFAULT_WELL_FLOW_LPM = 3000` (`water-rights.ts:37`). `wellCapacityMm` (`water-rights.ts:220`) is linear in `capacityLpm`, so buying the domestic well cuts daily delivery from ~1.07 mm/day to ~0.05 mm/day on 40 acres - roughly 20x worse than doing nothing. The tool description does not warn about this substitution.
- **IW-05: drought cutoffs and reliable-flow math are unwired.** `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceCostCents`, and `selectWaterSource` are used only inside `catalog/water.ts` (notably by `selectWaterSource` at line 107) and in tests; no live engine/tool caller exists. `buy_water_right` writes `capacityLpm: source.max_flow_lpm` (water.ts:196) with no `reliability_pct` or drought reduction, so a 75%-reliable surface right always delivers full flow.
- `buy_water_right` charges a provisional formula (`source.annual_limit_ml * 2500 * years + source.max_flow_lpm * 100 * years + acres * 1000`, water.ts:88-92) that is not tied to the catalog `energy_cost_cents_per_kwh`/`energy_kwh_per_ml` used later in energy settlement; the purchased source's energy fields *are* stored and used at irrigation completion (`water-rights.ts:848-857`), so the purchase price and pumping price are separate provisional numbers.

## Exact fixes

1. In `src/farmbench/tools/registry/water.ts#buy_water_right`, if an implied right/well already exists for the field, compare `source.max_flow_lpm` against the current `well.capacityLpm` and either refuse with a `WELL_CAPACITY_REGRESSION` code or require an explicit `allowCapacityReduction` argument; surface the trade-off in the tool description.
2. Wire `waterSourceReliableFlowLpm(source, source.reliability_pct/100)` (and a drought severity from the active climate state through `waterSourceDroughtAvailability`) into the `capacityLpm` written in `buy_water_right` and into `checkIrrigationFeasibility`/`applyIrrigateCompletion` via `wellCapacityMm`, so a surface right actually honours its reliability and drought cutoff.
3. Call `selectWaterSource` from the buy path (or expose it as an advice tool) so the agent is pointed at the cheapest source that can physically deliver the required annual volume instead of guessing between `domestic_well` and `river_surface_right`.
