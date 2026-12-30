# 02 — Trafficability: is the block real and reason-specific?

**Stage question:** do `isTrafficable` and `soilTrafficabilityReason` genuinely block fieldwork
when the soil is saturated or frozen, and does the agent get a specific reason?

**Evidence classes:** `runtime-probed` (`probe-mud-trafficability.seed1.out` →
`pureTrafficability`, `createTillOnFrozen`, `createTillOnSaturated`, `createPlantOnFrozen`),
`source-verified` (`src/farmbench/engine/soil.ts`,
`src/farmbench/engine/agronomy.ts`), `doc-verified` (`lat.md/crops.md#Soil`,
`lat.md/weather.md#Work windows`).

## The mechanics as written

`soil.ts:466-476`:

```
soilTrafficabilityReason(soil):
  if temperatureC < 2                       -> 'frozen'
  if plantAvailableWaterFraction >= 0.85    -> 'saturated'
     or waterFilledPoreSpace >= 0.75
  else                                      -> 'trafficable'
```

`isTrafficable` is exactly `reason === 'trafficable'`
(`soil.ts:684-686`). The two ceilings are exported
constants `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and
`TRAFFICABILITY_MAX_WFPS = 0.75` (`soil.ts:404, 412`).

The agronomy pass recomputes and persists `field.trafficable` every quarter-day tick from
`isTrafficable(soil) || tileReopensField(...)` and `!floodActive`
(`agronomy.ts:1490-1502`). That persisted boolean
is what the scheduler reads.

## Measured behaviour (seed 1, field F-001)

| State | `temperatureC` | `waterMm` | WFPS | Reason | `isTrafficable` |
|---|---|---|---|---|---|
| Opening | 10 | 140 | 0.35 | `trafficable` | true |
| Frozen | 0 | 140 | 0.35 | `frozen` | false |
| Wet but under the ceiling | 15 | 140 | 0.35 | `trafficable` | true |
| At field capacity (200 mm) | 15 | 200 | 0.50 | `saturated` | false |

The reason word is specific ("frozen" vs "saturated"), and the block is honoured by the
scheduler and by the planting/harvest gates.

## Is the block real?

**Yes, in the scheduler and in planting/harvest. Partly broken at order creation.**

- A `till` order created while the field is trafficable, then frozen mid-order, is paused by
  the scheduler with `pausedReason: "field not trafficable"` and makes **zero** progress: no
  engine hours, no condition loss, no fuel draw (`scheduler.frozenMidOrder`: `lastProgressHours
  0`, machine unchanged 55 / 5800 / 250 L). On thaw the next tick it resumes and works 4.717 h
  (`consequence.afterThaw`).
- `plant_field` on a frozen field returns the registered code `FIELD_NOT_TRAFFICABLE` with
  `soilTrafficBlock: "frozen"` (`createPlantOnFrozen`).
- `start_work_order` (operation `till`) on a frozen **or** saturated field returns
  `HARNESS_ERROR` (`harness: true`, message "tool start_work_order returned unregistered result
  code TRAFFICABILITY") — see [findings F-01](findings-and-fixes.md#f-01-critical--trafficability-is-not-a-registered-result-code).
  That is a real refusal, but the agent sees a harness fault instead of a soil reason.

## Two calibration problems

### 1. The WFPS gate is effectively unreachable

`waterFilledPoreSpace = waterMm / (saturation × 1000)` (`soil.ts:355-367`).
For the opening loam (`saturation: 0.4`, `fieldCapacityMm: 200`, `wiltingPointMm: 80` the pore
volume is 400 mm, so at field capacity WFPS is only 0.50. Reaching `0.75` requires 300 mm of
water — 1.5× field capacity. In practice the `plantAvailableWaterFraction >= 0.85` clause
(water ≥ 182 mm for this soil) is the only water-based trigger; the "live WFPS" ceiling added
to stop soaked profiles does not fire under normal drainage. The same 0.75 threshold is
documented in `lat.md/crops.md#Soil` as a live ceiling.

### 2. Docs claim a GDD gate that is not implemented

`lat.md/crops.md#Crop development` states: "GDD accrues only while the seedbed is trafficable
and the thermal gate is open". In the code `cropGdd` is computed by `quarterlyCropGdd` for
every non-frost tick (`agronomy.ts:1408-1422`)
and `trafficable` is not consulted. A waterlogged stand still accrues GDD.

## What works

- Both gates (`frozen` below 2 °C, `saturated` at 85% PAW) exist, are shared by the gate and
  its reason, and produce a reason-specific verdict.
- The scheduler and the planting/harvest tools honour the verdict.
- Flood events force `trafficable = false` directly (`agronomy.ts:1500`).

## What is broken or missing

1. **`TRAFFICABILITY` is an unregistered tool code** — see F-01. Every `start_work_order`
   operation that routes through `createOperationWorkOrder`'s window gate
   (`registry-work-orders.ts:1097`)
   fails as a harness error on frozen or saturated ground.
2. **WFPS ceiling is dead in practice** (F-04).
3. **GDD is not gated on trafficability** despite the doc (F-07).
4. **No "will be trafficable tomorrow" projection** — the agent sees today's flag, and the
   weather forecast in `get_field_status` is precipitation/temperature only; there is no soil
   moisture / workability projection for the next 24–72 h.

## Fixes

- Register `TRAFFICABILITY` (or map it to `FROZEN_GROUND` / `SOIL_SATURATED` in
  `workWindowGateForOrder`) — exact edits in
  [findings-and-fixes.md](findings-and-fixes.md#f-01-critical--trafficability-is-not-a-registered-result-code).
- Recalibrate `TRAFFICABILITY_MAX_WFPS` to a value reachable relative to field capacity
  (e.g. 0.55–0.60 on the current saturation scale) or derive it from `fieldCapacityMm`.
- Gate `cropGdd` on `trafficable` if the doc is authoritative, or remove the sentence.
- Publish a bounded 3-day soil-workability projection on `get_field_status` using the same
  `weatherOutlook` forecast plus `updateSoilWithFlux`.

**Evidence class:** `runtime-probed` + `source-verified` + `doc-verified`.
