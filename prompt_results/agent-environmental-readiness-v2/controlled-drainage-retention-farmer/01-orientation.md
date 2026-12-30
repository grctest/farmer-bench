# Stage 1 — Orientation

**Question:** does the field readout expose outlet mode, blocked flag, drainage
coefficient and trafficability?

- Evidence class: `source-verified` + `runtime-probed` (seed 1,
  `probes/probe-orientation.seed1.ts` → `probes/probe-orientation.seed1.out`).
- Status: **exposed and reachable, with two readout gaps.**

## What works

Four public readouts expose the drainage seam on seed 1 after `install_tile`
(3,800,000 cents) and `manage_water_ops {action:"outlet", mode:"controlled"}`:

| Surface | outlet mode | blocked flag | coefficient | trafficability |
|---|---|---|---|---|
| `get_drainage_status` | `outletControl` | `outletBlocked` | `effectiveDrainageMmPerDay` (7.8), `retentionPct` (35) | absent |
| `get_drainage_risk` | `outletControl` | `outletBlocked` | `effectiveDrainageMmPerDay` (7.8) | `trafficabilityReason` |
| `get_field_status` | raw `drainage.outletControl` | raw `drainage.outletBlocked` | `effectiveDrainageMmPerDay` (7.8), `drainageRetention.fraction` (0.35) | `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace` |
| `get_observation` | raw `drainage` | raw `drainage` | `effectiveDrainageMmPerDay`, `drainageRetention` | `trafficable`, `trafficabilityReason` |
| `manage_water_ops {action:"status"}` | `outlets[].mode`, `setDay` | **absent** | absent | absent |

The state mutation is genuine: after `block` the persisted field record,
`get_drainage_status` and `get_field_status` all report `outletBlocked: true`,
and the effective coefficient drops to 1.95 mm/day.

## What is broken or missing

1. **`manage_water_ops status` hides the blocked flag.** The `status` action
   filters `fields.filter(field => field.drainage?.outletControl !== undefined)`
   and then emits only `{fieldId, mode, setDay}`. On a field blocked without ever
   setting an outlet mode (`block` only), `outlets` is `[]` and the agent cannot
   see the block through this tool
   (`src/farmbench/tools/registry/water-operations.ts:326-356`).
2. **Coefficient readout contradicts the retention readout.** `retentionPct` is
   computed with `state.clock.day` (grows 35 → 60) while
   `effectiveDrainageMmPerDay` calls
   `effectiveDrainageCoefficientMmPerDay(drainage)` with no clock day, which
   resolves the controlled-outlet factor at age 0 (0.65 × 12 = 7.8) forever
   (`src/farmbench/engine/tile-drainage.ts:266-280`,
   `src/farmbench/tools/registry/infrastructure.ts:1104-1109`).
3. **No drainage alert for a blocked outlet or held retention.** The only
   drainage observation alert is the tile blowout alert
   (`src/farmbench/engine/observe-alerts.ts:1475-1481`); a blocked outlet never
   raises an alert, so nothing in the observation prompts the agent to inspect it.

## How to fix

- Add `outletBlocked` (and `effectiveDrainageMmPerDay`) to the `outlets` rows in
  `manage_water_ops status`, and include fields where
  `drainage.outletBlocked === true` regardless of whether a mode was set.
- Thread the clock day into `effectiveDrainageCoefficientMmPerDay` so every
  coefficient readout agrees with `retentionPct` (see
  `findings-and-fixes.md` finding 3).
- Add a `drainage:outlet_blocked:<fieldId>` observation alert with
  `enablingTool: manage_water_ops action:unblock`.

## References

- `lat.md/land-water.md#Drainage`
- `lat.md/land-water.md#Water operations`
- `lat.md/crops.md#Soil`
- `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`
- `src/farmbench/tools/registry/observability.ts#get_drainage_risk`
- `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`
- `src/farmbench/engine/observe-views.ts#drainageRetentionReadout`
