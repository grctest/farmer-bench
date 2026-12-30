# 07 — Operation, capacity, buffers and refuel

## Verdict for this stage

**Partially functional.** Cut rate, condition scaling, trafficability, fuel and
service gating are wired; cooler capacity is not enforced at the cut (FC-F4) and
the two per-cut hour authorities disagree (FC-F5).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Cut rate (area) | `flower_cutter` `acres_per_hour: 2.5`; `FLOWER_CUT_HOURS_PER_ACRE` 12/8 h/ac | area rate and labour rate published | source-verified |
| Stem cut rate | `FLOWER_CUT_STEM_CUT_RATE = 2500` (`labor.ts:24`) | stems/hour for order-hours accrual | source-verified |
| Condition → rate | `machineWorkRateFactor` | 0 grounded; 0.8–0.9 40–69; 1.0 70+ | source-verified |
| Diesel burn | `machinery.ts#machineFuelBurnL` (line 1627) + `terrainFuelUplift` | per-operation burn from machine/catalog | source-verified |
| Fuel reserve | `FUEL_TANK_RESERVE_L = 5`; `machineFuelBurnL` | reserve enforced | source-verified |
| Bulk / delivery bands | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` 1000 L 5 %, 500 L 2 %; `FUEL_DELIVERY_FEE_CENTS_PER_L 15` | published | source-verified |
| Diesel price authority | `dieselQuoteCentsPerL` / `deliveredFuelPriceCentsPerL` | catalog diesel product with fallback 120c | source-verified |
| Cut stem / bunch capacity | `harvestToInventory` (`harvest.ts:828`) | bunch lot minted with integer bunch quantity | source-verified |
| Cooler gate at cut | `flowerCoolingGate` (`infrastructure-assets.ts:464`) | requires a serviceable cooler (`COOLING_REQUIRED`) | source-verified |
| Cooler capacity at cut | `flowerCoolerCapacityGate` (`infrastructure-assets.ts:564`) | **not called at harvest completion** | source-verified |
| Cooler capacity at hold | `tools/registry/storage.ts#holdFlowers` | calls `flowerCoolerCapacityGate`; `COOLER_FULL` on overflow | source-verified |
| Partial field boundary | `advanceWorkOrder` coverage (`isOrderCoverageComplete`) | stops at stored boundary, resumes later | source-verified |
| Empty tank | scheduler fuel gate | transfer/refuel queue path; tank burn computed from current fuel | source-verified |

## Trace

1. **Cut rate.** A flower harvest order carries `areaRateAcH` derived from the
   bound implement's catalog `acres_per_hour` (2.5) and the order's geometry.
   `machineWorkRateFactor` scales productive hours by machine condition.
2. **Labour hours.** Two authorities exist: `flowerCutHoursForAcres` books 12 h/ac
   for `cut_flowers` (8 for sunflower) in `postFlowerCutLabour`; the Night labour
   pass instead uses `flowerCutBookedHours` (`stems / 2500`, capped at 24 h), which
   for a full-yield stand is 48 h/ac raw and clamps at 24 h. The mismatch is FC-F5.
3. **Fuel.** The scheduler posts `workOrderFuelBurnL` using
   `dieselQuoteCentsPerL`, terrain uplift, and `machineFuelBurnL`. If the tank is
   at reserve, the pass queues/refuels rather than burn free fuel.
4. **Cooler.** At completion `flowerCoolingGate` requires a serviceable cooler; if
   absent the order is requeued with `COOLING_REQUIRED` and the stand stays intact.
   **Capacity** is not checked: the cut mints a bunch lot regardless of cooler
   remaining capacity. Only `hold_flowers` enforces `flowerCoolerCapacityGate`
   (`COOLER_FULL`). So the "how many bunches can be accepted" gate is advisory at
   the cut point (FC-F4).
5. **Partial field.** Coverage masks stop the pass at the stored boundary; the
   completion only runs at 100 %.

## Findings

- **FC-F4 (Medium):** enforce cooler capacity at cut settlement or block/queue the
  overflow rather than discovering `COOLER_FULL` at hold time.
- **FC-F5 (Medium):** unify the two per-cut hour authorities.

## Proposed regression scenarios

- **Positive:** serviceable cooler with remaining capacity; cut mints the lot and
  `hold_flowers` succeeds.
- **Negative:** cooler at capacity; expect a specific `COOLER_FULL` refusal or a
  queued order — not an unconstrained mint.
- **Fuel:** empty tank must enter the refuel path, not complete the cut.
