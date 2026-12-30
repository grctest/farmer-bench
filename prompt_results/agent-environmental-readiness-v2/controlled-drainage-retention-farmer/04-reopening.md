# Stage 4 — Reopening

**Question:** does trafficability follow the retained water so field work is
genuinely delayed?

- Evidence class: `source-verified` + `runtime-probed` (seed 1,
  `probes/probe-reopening.seed1.ts` → `probes/probe-reopening.seed1.out`).
- Status: **partial — the persisted `trafficable` flag follows drainage, but the
  work-window and planting gates disagree with it, and controlled retention does
  not delay anything.**

## What works

`soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:466`) closes a field
when `temperatureC < 2`, or plant-available water fraction ≥ 0.85, or WFPS ≥ 0.75.
On the shipped loam (field capacity 200, wilting point 80, saturation 400 mm)
the water-fraction gate closes at 182 mm and the WFPS gate at 300 mm (stored
water is capped at 200 mm, so the WFPS gate cannot fire).

`agronomyFieldSettlement` recomputes the persisted flag each tick
(`src/farmbench/engine/agronomy.ts:1500-1509`):

```
trafficable = !floodActive && (isTrafficable(soil) || tileReopensField(...) || trafficOverride)
```

`tileReopensField` (`src/farmbench/engine/tile-drainage.ts:469`) uses
`effectiveDrainageCoefficientMmPerDay` and the persisted
`trafficabilityGain` from `drainageTrafficabilityGain`
(`src/farmbench/engine/tile-drainage.ts:450`), so tile condition and outlet
blocking do change whether the readout says the field reopened.

Probe at water 199 (day 100 morning, after one tick):

| outlet | water after | `field.trafficable` | `tileReopensField` | raw `isTrafficable` | work window w/ field flag | work window w/ raw soil | `plant_field` |
|---|---|---|---|---|---|---|---|
| free | 197.325 | true | true | false | `OK` | `TRAFFICABILITY` | `FIELD_NOT_TRAFFICABLE` |
| controlled | 195.375 | true | true | false | `OK` | `TRAFFICABILITY` | `FIELD_NOT_TRAFFICABLE` |
| blocked | 197.325 | **false** | false | false | `TRAFFICABILITY` | `TRAFFICABILITY` | `FIELD_NOT_TRAFFICABLE` |

## What is broken or missing

1. **The work-window order gate ignores the reopened flag.** The shared work
   window assessment accepts a `trafficable` argument and `manage_work_windows
   read` passes `field.trafficable` (`src/farmbench/tools/registry/work-windows.ts`),
   but `createOperationWorkOrder` calls
   `workWindowGateForOrder(state, operation, isTrafficable(field.soil) || trafficOverride)`
   (`src/farmbench/tools/registry-work-orders.ts:1097-1100`). A tiled field that
   the readout says is trafficable is still refused with
   `WORK_WINDOW_CLOSED` / `TRAFFICABILITY` at order creation.
2. **The planting gate re-checks the raw soil.** `createPlantWorkOrder`
   refuses unless `field.trafficable` **and** `soilTrafficabilityReason(...) ===
   'trafficable'` (`src/farmbench/tools/registry-work-order-planting.ts:921-929`),
   so `tileReopensField` can never let an agent plant on a saturated profile; the
   probe returns `FIELD_NOT_TRAFFICABLE` with `soilTrafficBlock: "saturated"`
   while `get_field_status` reports `trafficable: true`. The harvest gate uses
   only `field.trafficable`
   (`src/farmbench/tools/harvest-gates.ts:282`,
   `src/farmbench/tools/registry-work-order-harvest.ts:258`), so planting and
   harvest disagree about the same field on the same day.
3. **Controlled outlet does not delay reopening — it accelerates it.** Because
   of the inverted threshold in `tileDrainageForSoilWater` (stage 3), the
   controlled field is drier (195.375) than the open field (197.325), so its
   reopening is earlier, not later. The delayed-reopening behaviour the lens
   wants only arises from `block` (fixed 0.25 coefficient → 3 mm/day, fails the
   one-day reopen at 199 mm).
4. **No work-window cost from a wet spell** (see stage 5): on seed 1 and seed 2
   the stored water never reaches the 182 mm threshold, so no day between the
   wet-spell comparisons is closed for trafficability.

## How to fix

- Make `tileReopensField` the single trafficability authority and use it in
  every gate: replace `isTrafficable(field.soil)` in
  `workWindowGateForOrder` call sites with the persisted `field.trafficable`
  (or a shared `fieldTrafficableForWork(field)` helper that includes
  `tileReopensField`), and drop the extra
  `soilTrafficabilityReason(...) !== 'trafficable'` clause from
  `createPlantWorkOrder` (lines 921-929 and 1901-1909) so planting and harvest
  apply the same rule.
- Fix the threshold inversion in `tileDrainageForSoilWater` so a controlled
  outlet really holds water and therefore delays `tileReopensField` reopening.

## References

- `lat.md/weather.md#Work windows`
- `lat.md/crops.md#Soil`
- `src/farmbench/engine/soil.ts#soilTrafficabilityReason`
- `src/farmbench/engine/soil.ts#isTrafficable`
- `src/farmbench/engine/tile-drainage.ts#tileReopensField`
- `src/farmbench/engine/agronomy.ts` trafficable settlement (`1500-1509`)
- `src/farmbench/engine/work-windows.ts#assessWorkWindow`
- `src/farmbench/tools/registry-work-orders.ts:1097`
- `src/farmbench/tools/registry-work-order-planting.ts:921-929`
- `src/farmbench/tools/harvest-gates.ts:282`
